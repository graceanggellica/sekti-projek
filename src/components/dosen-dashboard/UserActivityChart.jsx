"use client";

import { Paper, Text, Title, Box, Loader, Center } from "@mantine/core";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function UserActivityChart({
  data = [],
  loading = false,
  title = "Aktivitas Mahasiswa",
  description = "Interaksi dalam 14 hari terakhir",
}) {
  const hasData = data && data.length > 0;

  return (
    <Paper radius="md" p="md" withBorder shadow="sm" style={{ background: "#FFFFFF" }}>
      <Title order={6}>{title}</Title>
      <Text size="xs" c="dimmed">
        {description}
      </Text>

      <Box style={{ height: 220, width: "100%" }} mt="sm">
        {loading ? (
          <Center h="100%">
            <Loader />
          </Center>
        ) : hasData ? (
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAktivitas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#12B886" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#12B886" stopOpacity={0} />
                </linearGradient>
              </defs>

              <XAxis dataKey="date" stroke="#868E96" tick={{ fontSize: 12 }} />
              <YAxis stroke="#868E96" tick={{ fontSize: 12 }} allowDecimals={false} />
              <CartesianGrid strokeDasharray="3 3" stroke="#E9ECEF" />
              <Tooltip
                labelFormatter={(value) => `Tanggal: ${value}`}
                formatter={(value) => [value, "Total"]}
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#DEE2E6",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  padding: "8px 12px",
                }}
              />
              <Area type="monotone" dataKey="count" stroke="#12B886" strokeWidth={2} fillOpacity={1} fill="url(#colorAktivitas)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Center h="100%">
            <Text c="dimmed" size="sm">
              Belum ada aktivitas pada rentang waktu ini.
            </Text>
          </Center>
        )}
      </Box>
    </Paper>
  );
}
