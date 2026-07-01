import { useState, useEffect } from "react";

/**
 * Custom hook untuk mengambil data progres coding task berdasarkan slug/ID minggu.
 * @param {string} slugOrId - Slug atau ID unik untuk materi/minggu.
 */
export function useCodingTaskProgress(slugOrId) {
  const [taskDefinition, setTaskDefinition] = useState(null);
  const [studentProgress, setStudentProgress] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slugOrId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const fetchProgress = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/weeks/${slugOrId}/coding-task/progress`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Gagal mengambil data progres coding task.");
        }

        const data = await response.json();
        setTaskDefinition(data.taskDefinition);
        setStudentProgress(data.studentProgress || []);
        setStatistics(data.statistics);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProgress();

    return () => {
      controller.abort();
    };
  }, [slugOrId]);

  return { taskDefinition, studentProgress, statistics, loading, error };
}

