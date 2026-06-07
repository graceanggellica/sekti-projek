"use client";

import { Paper, Title, Text, SimpleGrid, Badge, Group } from "@mantine/core";

function SummaryCard({ label, value, description, color = "teal" }) {
  return (
    <Paper withBorder radius="md" p="md" shadow="xs">
      <Group justify="space-between" mb="xs">
        <Text size="sm" c="dimmed">
          {label}
        </Text>
        <Badge color={color} variant="light">
          {description}
        </Badge>
      </Group>
      <Title order={3}>{value}</Title>
    </Paper>
  );
}

export default function XapiSummaryCards({ resultSummary, durationSummary }) {
  if (!resultSummary && !durationSummary) {
    return null;
  }

  const cards = [];

  if (resultSummary) {
    cards.push({
      key: "completion",
      label: "Completion Rate",
      value: `${resultSummary.completionRate}%`,
      description: `${resultSummary.completionTrue} dari ${resultSummary.statementsWithCompletion || 0}`,
      color: "teal",
    });
    cards.push({
      key: "success",
      label: "Success Rate",
      value: `${resultSummary.successRate}%`,
      description: `${resultSummary.successTrue} dari ${resultSummary.statementsWithSuccess || 0}`,
      color: "green",
    });
    cards.push({
      key: "score",
      label: "Rata-rata Skor (scaled)",
      value:
        resultSummary.averageScaledScore == null
          ? "-"
          : (resultSummary.averageScaledScore * 100).toFixed(1) + "%",
      description: `${resultSummary.statementsWithScore} statement`,
      color: "blue",
    });
  }

  if (durationSummary) {
    const minutes = durationSummary.averageSeconds == null ? null : durationSummary.averageSeconds / 60;
    cards.push({
      key: "duration",
      label: "Durasi Rata-rata",
      value: minutes == null ? "-" : `${minutes.toFixed(1)} menit`,
      description: `${durationSummary.samples} sampel`,
      color: "violet",
    });
  }

  return (
    <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
      {cards.map((card) => (
        <SummaryCard
          key={card.key}
          label={card.label}
          value={card.value}
          description={card.description}
          color={card.color}
        />
      ))}
    </SimpleGrid>
  );
}
