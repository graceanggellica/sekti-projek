// useFeedbackChartsData.js
import { useMemo } from "react";

// Terima 'studentData' sebagai argumen
export function useFeedbackChartsData(studentData = []) {
  // Agregasi jumlah feedback per kelas
  const submissionsByClass = useMemo(() => {
    // Filter hanya yang sudah submit untuk chart ini
    const completedSubmissions = studentData.filter((s) => s.status === "COMPLETED");
    const grouped = completedSubmissions.reduce((acc, item) => {
      // ... (logika grouping tetap sama)
      const className = item.student?.kelas || "N/A";
      if (!acc[className]) {
        acc[className] = { name: className, total: 0 };
      }
      acc[className].total += 1;
      return acc;
    }, {});
    return Object.values(grouped);
  }, [studentData]);

  // BARU: Data untuk perbandingan COMPLETED vs NOT_STARTED
  const statusBreakdown = useMemo(() => {
    const counts = studentData.reduce(
      (acc, item) => {
        if (item.status === "COMPLETED") {
          acc.completed += 1;
        } else {
          acc.notStarted += 1;
        }
        return acc;
      },
      { completed: 0, notStarted: 0 }
    );

    return [
      { name: "Sudah Mengisi", value: counts.completed, color: "#2f9e44" }, // Green
      { name: "Belum Mengisi", value: counts.notStarted, color: "#adb5bd" }, // Gray
    ];
  }, [studentData]);

  return { submissionsByClass, statusBreakdown };
}

