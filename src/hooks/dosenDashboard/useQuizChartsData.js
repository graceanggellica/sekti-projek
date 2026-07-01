import { useMemo } from "react";

export function useQuizChartsData(students = []) {
  const classAggregates = useMemo(() => {
    const grouped = students.reduce((acc, student) => {
      const kelas = student.kelas || "Tidak diketahui";
      if (!acc[kelas]) {
        acc[kelas] = {
          kelas,
          totalScore: 0,
          count: 0,
          passed: 0,
        };
      }

      acc[kelas].count += 1;
      if (typeof student.score === "number") {
        acc[kelas].totalScore += student.score;
      }
      if (student.status === "PASSED") {
        acc[kelas].passed += 1;
      }
      return acc;
    }, {});

    return Object.values(grouped).map((item) => {
      const averageScore = item.count > 0 ? item.totalScore / item.count : 0;
      const passRate = item.count > 0 ? (item.passed / item.count) * 100 : 0;
      return {
        kelas: item.kelas,
        averageScore: Number(averageScore.toFixed(1)),
        passRate: Number(passRate.toFixed(1)),
      };
    });
  }, [students]);

  const statusBreakdown = useMemo(() => {
    const counts = students.reduce(
      (acc, student) => {
        const key = student.status || "UNKNOWN";
        if (!acc[key]) acc[key] = 0;
        acc[key] += 1;
        return acc;
      },
      {
        PASSED: 0,
        FAILED: 0,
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

