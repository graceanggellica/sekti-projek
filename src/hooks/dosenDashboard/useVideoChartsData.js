import { useMemo } from "react";

export function useVideoChartsData(students = []) {
  const classAggregates = useMemo(() => {
    const grouped = students.reduce((acc, student) => {
      const kelas = student.kelas || "Tidak diketahui";
      if (!acc[kelas]) {
        acc[kelas] = {
          kelas,
          totalCompletion: 0,
          totalStudents: 0,
          completed: 0,
          inProgress: 0,
          notStarted: 0,
        };
      }

      acc[kelas].totalStudents += 1;
      acc[kelas].totalCompletion += student.watchPercentage ?? 0;
      if (student.status === "COMPLETED") acc[kelas].completed += 1;
      else if (student.status === "IN_PROGRESS") acc[kelas].inProgress += 1;
      else acc[kelas].notStarted += 1;

      return acc;
    }, {});

    return Object.values(grouped).map((item) => {
      const avgCompletion = item.totalStudents
        ? item.totalCompletion / item.totalStudents
        : 0;
      return {
        kelas: item.kelas,
        averageCompletion: Number(avgCompletion.toFixed(1)),
        completed: item.completed,
        inProgress: item.inProgress,
        notStarted: item.notStarted,
      };
    });
  }, [students]);

  const statusBreakdown = useMemo(() => {
    const counts = students.reduce(
      (acc, student) => {
        acc[student.status] = (acc[student.status] || 0) + 1;
        return acc;
      },
      {
        COMPLETED: 0,
        IN_PROGRESS: 0,
        NOT_STARTED: 0,
      }
    );

    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => ({ key, name: key.replace(/_/g, " "), value }));
  }, [students]);

  return { classAggregates, statusBreakdown };
}

