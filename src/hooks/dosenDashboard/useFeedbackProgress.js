// useFeedbackProgress.js
import { useState, useEffect } from "react";

export function useFeedbackProgress(slugOrId) {
  const [week, setWeek] = useState(null);
  // Ganti nama state dari 'submissions' menjadi 'studentData'
  const [studentData, setStudentData] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slugOrId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchFeedbackProgress = async () => {
      // ... (logika fetch, loading, error tetap sama)
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/weeks/${slugOrId}/feedback`, { signal: controller.signal });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Gagal mengambil data.");
        }

        const data = await response.json();
        setWeek(data.week);
        // Sesuaikan dengan nama field baru dari API
        setStudentData(data.studentFeedbackData || []);
        setStatistics(data.statistics);
      } catch (err) {
        if (err.name !== "AbortError") setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchFeedbackProgress();

    return () => {
      controller.abort();
    };
  }, [slugOrId]);

  // Kembalikan state yang sudah diganti namanya
  return { week, studentData, statistics, loading, error };
}

