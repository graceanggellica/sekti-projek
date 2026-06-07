'use client';
import { useEffect, useState } from 'react';

export default function PdfSlides({ pdfUrl, scale = 1.6, maxPages = 0 }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const mod = await import('pdfjs-dist/build/pdf');
        const { GlobalWorkerOptions, getDocument } = mod;
        // Serve ESM worker from local public/ to avoid CDN/cors issues
        GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const task = getDocument(pdfUrl);
        const pdf = await task.promise;
        const total = maxPages > 0 ? Math.min(maxPages, pdf.numPages) : pdf.numPages;

        const out = [];
        for (let i = 1; i <= total; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          const url = canvas.toDataURL('image/png');
          out.push(url);
          if (cancelled) return;
        }

        if (!cancelled) setImages(out);
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load PDF');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [pdfUrl, scale, maxPages]);

  if (error) {
    return (
      <section>
        <p style={{ color: 'red' }}>Gagal memuat PDF: {error}</p>
      </section>
    );
  }

  if (loading && images.length === 0) {
    return (
      <section>
        <p>Memuat halaman PDF...</p>
      </section>
    );
  }

  return (
    <>
      {images.map((src, idx) => (
        <section key={idx} data-background-color="#ffffff">
          <img
            src={src}
            alt={`Halaman ${idx + 1}`}
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </section>
      ))}
    </>
  );
}
