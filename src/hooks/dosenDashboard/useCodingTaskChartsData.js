import { useMemo } from "react";

/**
 * Mengolah data mentah progres coding task menjadi format siap pakai untuk chart.
 * @param {Array} studentProgress - Array data progres dari hook useCodingTaskProgress.
 */
export function useCodingTaskChartsData(studentProgress = []) {
  // Agregasi progres rata-rata per kelas
  const progressByClass = useMemo(() => {
    const grouped = studentProgress.reduce((acc, student) => {
      const className = student.student?.kelas || "N/A";
      if (!acc[className]) {
        acc[className] = {
          name: className,
          totalPercentage: 0,
          studentCount: 0,
        };
      }
      acc[className].totalPercentage += student.completionPercentage;
      acc[className].studentCount += 1;
      return acc;
    }, {});

    return Object.values(grouped).map((item) => ({
      name: item.name,
      // Hitung rata-rata penyelesaian per kelas
      averageCompletion: item.studentCount > 0 ? Number((item.totalPercentage / item.studentCount).toFixed(1)) : 0,
    }));
  }, [studentProgress]);

  // Data untuk pie chart perbandingan status
  const statusBreakdown = useMemo(() => {
    const counts = studentProgress.reduce(
      (acc, student) => {
        acc[student.overallStatus] = (acc[student.overallStatus] || 0) + 1;
        return acc;
      },
      { COMPLETED: 0, IN_PROGRESS: 0, NOT_STARTED: 0 }
    );

    return [
      { name: "Selesai", value: counts.COMPLETED, color: "#2f9e44" },
      { name: "Dikerjakan", value: counts.IN_PROGRESS, color: "#1971c2" },
      { name: "Belum Mulai", value: counts.NOT_STARTED, color: "#adb5bd" },
    ].filter((item) => item.value > 0); // Hanya tampilkan status yang ada
  }, [studentProgress]);

  return { progressByClass, statusBreakdown };
}

