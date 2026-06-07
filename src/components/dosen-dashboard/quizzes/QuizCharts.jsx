"use client";

import { Box, Group, Paper, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const STATUS_COLORS = {
  PASSED: "#12B886",
  FAILED: "#FA5252",
  IN_PROGRESS: "#339AF0",
  NOT_STARTED: "#ADB5BD",
};

const QuizCharts = ({ classAggregates = [], statusBreakdown = [] }) => {
  const isMobile = useMediaQuery("(max-width: 768px)");

  if (classAggregates.length === 0) {
    return (
      <Paper withBorder radius="lg" p="lg" shadow="sm">
        <Text c="dimmed" ta="center">
          Belum ada data mahasiswa untuk membuat chart.
        </Text>
      </Paper>
    );
  }

  return (
    <Stack gap="lg">
      <Paper withBorder radius="lg" p={isMobile ? "md" : "lg"} shadow="sm">
        <Stack gap="xs">
          <Group justify="space-between" align={isMobile ? "flex-start" : "center"} wrap>
            <Text fw={600}>Rata-rata Skor per Kelas</Text>
            <Text size="xs" c="dimmed" maw={isMobile ? "100%" : 360}>
              Nilai rata-rata kuis dan tingkat kelulusan di setiap kelas.
            </Text>
          </Group>
          <Box style={{ height: isMobile ? 260 : 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classAggregates} margin={{ top: 16, right: 24, left: 0, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9ECEF" />
                <XAxis dataKey="kelas" stroke="#868E96" tick={{ fontSize: isMobile ? 11 : 12 }} />
                <YAxis stroke="#868E96" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip formatter={(value, name) => [`${value}%`, name === "averageScore" ? "Rata-rata skor" : "Kelulusan"]} />
                <Legend wrapperStyle={{ fontSize: isMobile ? 12 : 13 }} formatter={(value) => (value === "averageScore" ? "Rata-rata skor" : "Kelulusan")}
                />
                <Bar dataKey="averageScore" fill="#12B886" radius={[6, 6, 0, 0]} />
                <Bar dataKey="passRate" fill="#339AF0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Stack>
      </Paper>

      <Paper withBorder radius="lg" p={isMobile ? "md" : "lg"} shadow="sm">
        <Stack gap="xs">
          <Group justify="space-between" align={isMobile ? "flex-start" : "center"} wrap>
            <Text fw={600}>Distribusi Status Peserta</Text>
            <Text size="xs" c="dimmed" maw={isMobile ? "100%" : 360}>
              Membandingkan jumlah mahasiswa berdasarkan status pengerjaan kuis.
            </Text>
          </Group>
          <Box style={{ height: isMobile ? 280 : 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={isMobile ? 50 : 60}
                  outerRadius={isMobile ? 100 : 110}
                  paddingAngle={4}
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.key] || "#CED4DA"} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value} mahasiswa`, name]} />
                <Legend wrapperStyle={{ fontSize: isMobile ? 12 : 13 }} />
              </PieChart>
            </ResponsiveContainer>
          </Box>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default QuizCharts;
