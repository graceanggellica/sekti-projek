import { Grid, Paper, Title, Text, Center } from "@mantine/core";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

export default function FeedbackChart({ submissionsByClass, statusBreakdown }) {
  // Cek apakah ada data untuk ditampilkan di salah satu chart
  const hasData = (submissionsByClass && submissionsByClass.length > 0) || (statusBreakdown && statusBreakdown.length > 0);

  if (!hasData) {
    return (
      <Center py="xl">
        <Text c="dimmed">Data tidak cukup untuk menampilkan grafik.</Text>
      </Center>
    );
  }

  return (
    <Grid>
      {/* Grafik 1: Jumlah Feedback per Kelas */}
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Jumlah Feedback Diterima per Kelas
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={submissionsByClass} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} />
              <Tooltip formatter={(value) => [`${value} feedback`, "Jumlah"]} cursor={{ fill: "rgba(233, 236, 239, 0.5)" }} />
              <Bar dataKey="total" name="Total Feedback" fill="#8884d8" barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>

      {/* Grafik 2: Perbandingan Partisipasi */}
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Partisipasi Feedback
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie data={statusBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                {statusBreakdown.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [`${value} mahasiswa`, name]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>
    </Grid>
  );
}
