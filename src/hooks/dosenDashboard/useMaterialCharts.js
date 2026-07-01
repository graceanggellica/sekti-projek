import { useMemo } from "react";

export function useMaterialCharts(students = []) {
  const classAggregates = useMemo(() => {
    const grouped = students.reduce((acc, student) => {
      const kelas = student.kelas || "Tidak diketahui";
      if (!acc[kelas]) {
        acc[kelas] = {
          kelas,
          count: 0,
          totalProgress: 0,
          completed: 0,
        };
      }

      acc[kelas].count += 1;
      acc[kelas].totalProgress += Number(student.progress ?? 0);
      if (student.status === "COMPLETED") {
        acc[kelas].completed += 1;
      }
      return acc;
    }, {});

    return Object.values(grouped).map((item) => {
      const averageProgress = item.count > 0 ? item.totalProgress / item.count : 0;
      const completionRate = item.count > 0 ? (item.completed / item.count) * 100 : 0;

      return {
        kelas: item.kelas,
        averageProgress: Number(averageProgress.toFixed(1)),
        completionRate: Number(completionRate.toFixed(1)),
        completed: item.completed,
        inProgress: item.count - item.completed,
      };
    });
  }, [students]);

  const totalCompletion = useMemo(() => {
    const completed = students.filter((student) => student.status === "COMPLETED").length;
    const inProgress = students.length - completed;

    return [
      { name: "Selesai", value: completed },
      { name: "Berjalan", value: inProgress },
    ];
  }, [students]);

  return { classAggregates, totalCompletion };
}

