import { Grid, Paper, Title, Text, Center } from "@mantine/core";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function CodingTaskChart({ progressByClass, statusBreakdown }) {
  const hasData = progressByClass && progressByClass.length > 0;

  if (!hasData) {
    return (
      <Center py="xl">
        <Text c="dimmed">Data tidak cukup untuk menampilkan grafik.</Text>
      </Center>
    );
  }

  return (
    <Grid>
      <Grid.Col span={{ base: 12, md: 8 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Rata-Rata Penyelesaian per Kelas
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={progressByClass} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} unit="%" />
              <Tooltip formatter={(value) => `${value}%`} cursor={{ fill: "rgba(233, 236, 239, 0.5)" }} />
              <Bar dataKey="averageCompletion" name="Penyelesaian" fill="#1c7ed6" barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper withBorder p="md" radius="md" style={{ height: "400px" }}>
          <Title order={5} mb="lg">
            Status Pengerjaan
          </Title>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie data={statusBreakdown} dataKey="value" nameKey="name" outerRadius={100} label>
                {statusBreakdown.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Paper>
      </Grid.Col>
    </Grid>
  );
}
