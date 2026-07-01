import { useEffect, useState } from "react";

export function useMaterialStudents(slug) {
  const [material, setMaterial] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;

    let canceled = false;

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/materials/${slug}/progress`);
        if (!response.ok) {
          throw new Error("Gagal memuat data mahasiswa");
        }
        const data = await response.json();

        if (!canceled) {
          setMaterial(data.material);
          setStudents(data.studentProgress ?? []);
        }
      } catch (err) {
        if (!canceled) {
          setError(err.message || "Terjadi kesalahan saat memuat data");
        }
      } finally {
        if (!canceled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      canceled = true;
    };
  }, [slug]);

  return { material, students, loading, error };
}

