"use client";

import { Paper, Title, Text } from "@mantine/core";

export default function QuizPage() {
  return (
    <Paper withBorder shadow="sm" p="xl" radius="lg">
      <Title order={2}>Halaman Quiz</Title>
      <Text mt="md" c="dimmed">
        Konten untuk manajemen quiz akan ditampilkan di sini. 📝
      </Text>
    </Paper>
  );
}
