import { useEffect, useState } from "react";

export function useQuizProgress(slug, quizId) {
  const [quiz, setQuiz] = useState(null);
  const [students, setStudents] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    let canceled = false;
    const controller = new AbortController();

    const fetchQuizProgress = async () => {
      setLoading(true);
      setError(null);

      try {
        const query = new URLSearchParams();
        if (quizId) query.set("quizId", quizId);

        const url = `/api/quizzes/${encodeURIComponent(slug)}/progress${
          query.toString() ? `?${query.toString()}` : ""
        }`;

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error("Gagal memuat data quiz");
        }

        const data = await response.json();
        if (canceled) return;

        setQuiz(data.quiz || null);
        setStudents(data.studentProgress ?? []);
        setStatistics(data.statistics || null);
      } catch (err) {
        if (canceled) return;
        if (err.name !== "AbortError") {
          setError(err.message || "Terjadi kesalahan saat memuat data quiz");
        }
      } finally {
        if (!canceled) {
          setLoading(false);
        }
      }
    };

    fetchQuizProgress();

    return () => {
      canceled = true;
      controller.abort();
    };
  }, [slug, quizId]);

  return { quiz, students, statistics, loading, error };
}

