import { Grid, Paper, Text, Title, Center, Stack } from "@mantine/core";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

// Warna untuk PieChart
const COLORS = {
  COMPLETED: "#2f9e44", // Teal/Green
  IN_PROGRESS: "#1971c2", // Blue
  NOT_STARTED: "#adb5bd", // Gray
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Paper withBorder shadow="md" radius="md" p="xs">
        <Text fw={500} mb={4}>
          {label}
        </Text>
        <Text size="sm">{`Rata-rata Penyelesaian: ${payload[0].value}%`}</Text>
      </Paper>
    );
  }
  return null;
};

export default function VideoCharts({ classAggregates, statusBreakdown }) {
  const hasData = classAggregates && classAggregates.length > 0;

  if (!hasData) {
    return (
      <Center py="xl">
        <Text c="dimmed">Data tidak cukup untuk menampilkan grafik.</Text>
      </Center>
    );
  }

  // Menyiapkan data untuk PieChart
  const pieData = statusBreakdown.map((item) => ({
    name: item.name.replace(/_/g, " "), // Mengganti NOT_STARTED menjadi Not Started
    value: item.value,
  }));

  return (
    <Grid>
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Rata-Rata Penyelesaian per Kelas
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={classAggregates} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="kelas" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} unit="%" />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(233, 236, 239, 0.5)" }} />
              <Bar dataKey="averageCompletion" name="Rata-rata Penyelesaian" fill="#228be6" barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Ringkasan Status
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" labelLine={false} outerRadius={100} fill="#8884d8" dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {statusBreakdown.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[entry.key]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [`${value} Mahasiswa`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>
    </Grid>
  );
}
