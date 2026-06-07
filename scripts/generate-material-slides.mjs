#!/usr/bin/env node
import 'dotenv/config';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { PrismaClient, MaterialSlideKind } from '@prisma/client';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createCanvas } from '@napi-rs/canvas';

const require = createRequire(import.meta.url);
const workerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;

const prisma = new PrismaClient();

function ensureEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const SUPABASE_URL = ensureEnv('NEXT_PUBLIC_SUPABASE_URL');
const SUPABASE_SERVICE_KEY = ensureEnv('SUPABASE_SERVICE_ROLE_KEY');
const STORAGE_BUCKET = process.env.MATERIAL_SLIDES_BUCKET ?? 'material-slides';
const RENDER_SCALE = Number(process.env.MATERIAL_SLIDE_RENDER_SCALE ?? 1.8);

const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

function parseArgs() {
  const args = process.argv.slice(2);
  const options = { slugs: [], regenerateAssets: false, all: false };
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '--slug' || token === '-s') {
      const value = args[i + 1];
      if (!value) throw new Error('Missing value for --slug');
      options.slugs.push(value);
      i += 1;
    } else if (token === '--all') {
      options.all = true;
    } else if (token === '--regenerate') {
      options.regenerateAssets = true;
    } else {
      throw new Error(`Unknown argument: ${token}`);
    }
  }
  if (!options.all && options.slugs.length === 0) {
    throw new Error('Provide --all or at least one --slug');
  }
  return options;
}

async function fetchMaterials({ all, slugs }) {
  if (all) {
    return prisma.material.findMany({
      where: { pdfUrl: { not: null } },
      select: { slug: true, pdfUrl: true },
      orderBy: { created_at: 'asc' },
    });
  }
  return prisma.material.findMany({
    where: { slug: { in: slugs }, pdfUrl: { not: null } },
    select: { slug: true, pdfUrl: true },
  });
}

async function downloadPdf(pdfUrl) {
  const response = await fetch(pdfUrl);
  if (!response.ok) {
    throw new Error(`Failed to download PDF ${pdfUrl}: ${response.status} ${response.statusText}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

async function renderSlides(pdfData) {
  const doc = await pdfjsLib.getDocument({ data: pdfData }).promise;
  const slides = [];
  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: RENDER_SCALE });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    const buffer = canvas.toBuffer('image/png');
    slides.push({
      index: pageNumber - 1,
      buffer,
      width: canvas.width,
      height: canvas.height,
    });
  }
  return slides;
}

async function resetExistingSlides(slug, removeAssets) {
  await prisma.materialSlide.deleteMany({ where: { material_slug: slug } });
  if (!removeAssets) return;

  const prefix = `materials/${slug}/slides/`;
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).list(prefix, { limit: 1000 });
  if (error && error.status !== 404) {
    throw new Error(`Failed to list existing slide assets for ${slug}: ${error.message}`);
  }
  if (!data || data.length === 0) return;

  const paths = data.map((item) => `${prefix}${item.name}`);
  const removal = await supabase.storage.from(STORAGE_BUCKET).remove(paths);
  if (removal.error) {
    throw new Error(`Failed to remove old slide assets for ${slug}: ${removal.error.message}`);
  }
}

async function uploadSlide(slug, slide) {
  const fileName = `slide-${String(slide.index + 1).padStart(3, '0')}.png`;
  const storagePath = path.posix.join('materials', slug, 'slides', fileName);
  const uploadResult = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, slide.buffer, { contentType: 'image/png', upsert: true });
  if (uploadResult.error) {
    throw new Error(`Failed to upload asset ${storagePath}: ${uploadResult.error.message}`);
  }
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
  if (!data || !data.publicUrl) {
    throw new Error(`Failed to resolve public URL for ${storagePath}`);
  }
  return { url: data.publicUrl, storagePath };
}

async function persistSlides(slug, assets) {
  const rows = assets.map((asset, index) => ({
    material_slug: slug,
    page_index: index,
    kind: MaterialSlideKind.PDF_PAGE,
    assetUrl: asset.url,
    payload: {
      storagePath: asset.storagePath,
      width: asset.width,
      height: asset.height,
    },
  }));

  await prisma.$transaction([
    prisma.materialSlide.createMany({ data: rows }),
    prisma.material.update({ where: { slug }, data: { totalSlides: rows.length } }),
  ]);
}

async function processMaterial(material, options) {
  if (!material.pdfUrl) {
    console.warn(`Material ${material.slug} has no pdfUrl; skipping.`);
    return;
  }
  console.log(`\nâ–¶ Converting ${material.slug} (${material.pdfUrl})`);

  await resetExistingSlides(material.slug, options.regenerateAssets);

  const pdfData = await downloadPdf(material.pdfUrl);
  const rendered = await renderSlides(pdfData);
  if (rendered.length === 0) {
    console.warn(`No render output for ${material.slug}`);
    return;
  }

  const uploaded = [];
  for (const slide of rendered) {
    const upload = await uploadSlide(material.slug, slide);
    uploaded.push({ ...upload, width: slide.width, height: slide.height });
  }

  await persistSlides(material.slug, uploaded);
  console.log(`âœ“ Saved ${uploaded.length} slides for ${material.slug}`);
}

async function main() {
  const options = parseArgs();
  const materials = await fetchMaterials(options);
  if (materials.length === 0) {
    console.log('No matching materials found.');
    return;
  }

  for (const material of materials) {
    try {
      await processMaterial(material, options);
    } catch (err) {
      console.error(`âœ— Failed processing ${material.slug}:`, err);
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
