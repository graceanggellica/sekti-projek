// src/lib/progressDb.js

// Client-side helpers that call internal API routes (server uses Prisma)
export async function upsertMaterialProgress(materialSlug, lastSlide, totalSlides) {
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ material_slug: String(materialSlug), last_slide: lastSlide, total_slides: totalSlides }),
      credentials: 'include',
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      return { error: j?.error || `http_${res.status}` };
    }
    return { error: null };
  } catch (e) {
    return { error: e?.message || 'unknown_error' };
  }
}

export async function completeMaterial(materialSlug, totalSlides) {
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'complete', material_slug: String(materialSlug), total_slides: totalSlides }),
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      return { error: j?.error || `http_${res.status}` };
    }
    const j = await res.json().catch(() => ({}));
    return { error: null, completed: !!j?.completed };
  } catch (e) {
    return { error: e?.message || 'unknown_error' };
  }
}

export async function insertQuizAttempt(quizId, { status = 'completed', score = null, correct = null, total = null, startedAt = null } = {}) {
  try {
    const res = await fetch('/api/quizAttempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quiz_id: String(quizId), status, score, correct, total, startedAt }),
      credentials: 'include',
      cache: 'no-store',
      // Ensure the request can complete during page unload/navigation
      keepalive: true,
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      return { error: j?.error || `http_${res.status}` };
    }
    return { error: null };
  } catch (e) {
    return { error: e?.message || 'unknown_error' };
  }
}

