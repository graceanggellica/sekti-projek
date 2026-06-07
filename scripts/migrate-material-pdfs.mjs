import { readFile } from "fs/promises";
import path from "path";
import process from "process";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

function ensureEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

const SUPABASE_URL = ensureEnv("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = ensureEnv("SUPABASE_SERVICE_ROLE_KEY");

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
  },
});

const materialsDir = path.resolve(__dirname, "..", "public", "materials");

const entries = [
  {
    slug: "introduction-oop",
    filename: "01 - Introduction to OOP.pdf",
  },
  {
    slug: "class-object",
    filename: "02 - Class and Object.pdf",
  },
  {
    slug: "encapsulation",
    filename: "03 - Encapsulation.pptx.pdf",
  },
  {
    slug: "class-diagram",
    filename: "04 - Class Diagram.pptx.pdf",
  },
];

async function uploadMaterialPdf(entry) {
  const localPath = path.join(materialsDir, entry.filename);
  const fileBuffer = await readFile(localPath);

  const bucketPath = `${entry.slug}/${entry.filename}`;

  const { error: uploadError } = await supabase.storage
    .from("materials")
    .upload(bucketPath, fileBuffer, {
      upsert: true,
      contentType: "application/pdf",
    });

  if (uploadError) {
    throw new Error(`Upload failed for ${entry.filename}: ${uploadError.message}`);
  }

  const { data: publicData } = supabase.storage.from("materials").getPublicUrl(bucketPath);
  const publicUrl = publicData?.publicUrl;
  if (!publicUrl) {
    throw new Error(`Unable to obtain public URL for ${bucketPath}`);
  }

  const updated = await prisma.material.update({
    where: { slug: entry.slug },
    data: { pdfUrl: publicUrl },
  });

  return { slug: entry.slug, publicUrl: updated.pdfUrl };
}

async function main() {
  const results = [];
  for (const entry of entries) {
    try {
      const res = await uploadMaterialPdf(entry);
      results.push({ ...res, status: "ok" });
      console.log(`✔ Uploaded ${entry.filename} -> ${res.publicUrl}`);
    } catch (error) {
      console.error(`✖ Failed processing ${entry.slug}:`, error.message);
      results.push({ slug: entry.slug, status: "error", message: error.message });
    }
  }

  console.table(results);
}

main()
  .catch((error) => {
    console.error("Unhandled error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
