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

const CHART_COLORS = ["#12B886", "#FAB005", "#339AF0", "#845EF7"];

const MaterialsCharts = ({ classAggregates = [], totalCompletion = [] }) => {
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
      <Paper withBorder radius="md" p="md" shadow="sm">
        <Stack gap="xs">
          <Group justify="space-between" align={isMobile ? "flex-start" : "center"} wrap>
            <Text fw={600} size="sm">Rata-rata Progress per Kelas</Text>
            <Text size="xs" c="dimmed" maw={isMobile ? "100%" : 360}>
              Menampilkan rata-rata progress (%) dan tingkat penyelesaian pada setiap kelas.
            </Text>
          </Group>
          <Box 
            style={{ 
              height: isMobile ? 220 : 250, 
              maxWidth: 450, 
              margin: "0 auto", 
              width: "100%" 
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={classAggregates} 
                margin={{ top: 16, right: 24, left: 0, bottom: 12 }}
                barGap={8}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E9ECEF" vertical={false} />
                <XAxis dataKey="kelas" stroke="#868E96" tick={{ fontSize: isMobile ? 11 : 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  stroke="#868E96"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fontSize: isMobile ? 11 : 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(0,0,0,0.02)" }}
                  contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                  formatter={(value, name) => [
                    `${value}%`,
                    name === "averageProgress" ? "Rata-rata progress" : "Tingkat penyelesaian",
                  ]}
                />
                <Legend
                  wrapperStyle={{ fontSize: isMobile ? 11 : 12, paddingTop: 10 }}
                  formatter={(value) => (value === "averageProgress" ? "Rata-rata progress" : "Tingkat penyelesaian")}
                />
                <Bar dataKey="averageProgress" fill="#12B886" radius={[4, 4, 0, 0]} barSize={isMobile ? 30 : 40} />
                <Bar dataKey="completionRate" fill="#339AF0" radius={[4, 4, 0, 0]} barSize={isMobile ? 30 : 40} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Stack>
      </Paper>

      <Paper withBorder radius="md" p="md" shadow="sm">
        <Stack gap="xs">
          <Group justify="space-between" align={isMobile ? "flex-start" : "center"} wrap>
            <Text fw={600} size="sm">Distribusi Penyelesaian</Text>
            <Text size="xs" c="dimmed" maw={isMobile ? "100%" : 360}>
              Perbandingan jumlah mahasiswa yang sudah menyelesaikan dan yang masih mengerjakan.
            </Text>
          </Group>
          <Stack gap="md" align="stretch">
            <Box style={{ height: 220, width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={totalCompletion}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={isMobile ? 40 : 50}
                    outerRadius={isMobile ? 70 : 85}
                    paddingAngle={4}
                  >
                    {totalCompletion.map((entry, index) => (
                      <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} mahasiswa`, "Jumlah"]} />
                  <Legend
                    verticalAlign="bottom"
                    height={30}
                    wrapperStyle={{ fontSize: isMobile ? 11 : 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Box>

            <Box 
              style={{ 
                height: isMobile ? 220 : 180, 
                maxWidth: 550, 
                margin: "0 auto", 
                width: "100%" 
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={classAggregates}
                  layout="vertical"
                  margin={{ top: 12, right: 32, left: 24, bottom: 0 }}
                  barSize={12}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9ECEF" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#868E96" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="kelas" stroke="#868E96" width={isMobile ? 60 : 80} axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: "rgba(0,0,0,0.02)" }}
                    contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}
                    formatter={(value) => [`${value} mahasiswa`, "Jumlah"]} 
                  />
                  <Legend
                    wrapperStyle={{ fontSize: isMobile ? 11 : 12, paddingTop: 10 }}
                    formatter={(value) => (value === "completed" ? "Selesai" : "Berjalan")}
                  />
                  <Bar dataKey="completed" stackId="status" fill="#12B886" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="inProgress" stackId="status" fill="#FAB005" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default MaterialsCharts;
