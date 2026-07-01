import { useEffect, useState } from "react";

export function useVideoProgress(slugOrId) {
  const [video, setVideo] = useState(null);
  const [students, setStudents] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slugOrId) return;

    let canceled = false;
    const controller = new AbortController();

    const fetchVideoProgress = async () => {
      setLoading(true);
      setError(null);

      try {
        const url = `/api/videos/${encodeURIComponent(slugOrId)}/progress`;
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error("Gagal memuat data video");
        }

        const data = await response.json();
        if (canceled) return;

        setVideo(data.video || null);
        setStudents(data.studentProgress ?? []);
        setStatistics(data.statistics || null);
      } catch (err) {
        if (canceled) return;
        if (err.name !== "AbortError") {
          setError(err.message || "Terjadi kesalahan saat memuat data video");
        }
      } finally {
        if (!canceled) {
          setLoading(false);
        }
      }
    };

    fetchVideoProgress();

    return () => {
      canceled = true;
      controller.abort();
    };
  }, [slugOrId]);

  return { video, students, statistics, loading, error };
}

