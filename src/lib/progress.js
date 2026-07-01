// Client-only helpers to compute progress based on localStorage
// Slides progress is computed from last viewed slide vs total
// Quiz progress is 100 if completed, else 0 (to match current UI semantics)

export function computeMaterialProgress(slug, quizId) {
  try {
    const totalStr =
      localStorage.getItem(`course:${slug}:lastSlide:total`) ||
      localStorage.getItem(`course:${slug}:total`) ||
      '0';
    const idxStr = localStorage.getItem(`course:${slug}:lastSlide`) || '0';

    const total = parseInt(totalStr, 10);
    const idx = parseInt(idxStr, 10);
    const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
    const safeIdx = Number.isFinite(idx) && idx >= 0 ? idx : 0;
    const slidesPct = safeTotal > 0 ? Math.round(((Math.min(safeIdx, safeTotal - 1) + 1) / safeTotal) * 100) : 0;

    const status = localStorage.getItem(`quiz:${quizId}:status`) || 'available';
    const quizPct = status === 'completed' ? 100 : 0;

    const avg = Math.round((slidesPct + quizPct) / 2);
    return { slidesPct, quizPct, avg };
  } catch {
    return { slidesPct: 0, quizPct: 0, avg: 0 };
  }
}

export function computeWeekProgressForIntro() {
  return computeMaterialProgress('introduction-oop', 'intro-oop');
}


