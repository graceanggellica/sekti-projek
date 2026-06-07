"use client";

import { Paper, Text, Title, Box, Center, Loader } from "@mantine/core";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

export default function XapiTopItemsChart({
  data = [],
  loading = false,
  title,
  description,
  color = "#1971C2",
}) {
  const hasData = data && data.length > 0;

  return (
    <Paper radius="md" p="md" withBorder shadow="sm" style={{ background: "#FFFFFF" }}>
      {title ? <Title order={6}>{title}</Title> : null}
      {description ? (
        <Text size="xs" c="dimmed">
          {description}
        </Text>
      ) : null}

      <Box style={{ height: 240, width: "100%" }} mt="sm">
        {loading ? (
          <Center h="100%">
            <Loader />
          </Center>
        ) : hasData ? (
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ top: 10, right: 20, left: 40, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9ECEF" />
              <XAxis type="number" stroke="#868E96" tick={{ fontSize: 12 }} allowDecimals={false} />
              <YAxis dataKey="label" type="category" stroke="#868E96" tick={{ fontSize: 12 }} width={220} />
              <Tooltip
                formatter={(value) => [value, "Total"]}
                contentStyle={{
                  borderRadius: "8px",
                  borderColor: "#DEE2E6",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  padding: "8px 12px",
                }}
              />
              <Bar dataKey="value" fill={color} radius={[4, 4, 4, 4]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Center h="100%">
            <Text c="dimmed" size="sm">
              Data belum tersedia untuk filter ini.
            </Text>
          </Center>
        )}
      </Box>
    </Paper>
  );
}
