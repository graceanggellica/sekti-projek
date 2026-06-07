"use client";

import { Avatar, Badge, Group, Paper, Progress, Stack, Text } from "@mantine/core";

// Komponen ini menerima satu objek 'student' sebagai prop
export default function StudentProgressItem({ student, index }) {
  const isCompleted = student.status === "COMPLETED";
  const displayIndex = typeof index === "number" ? index + 1 : "�";

  return (
    <Paper withBorder p="md" radius="md">
      <Group justify="space-between">
        <Group>
          {/* PERUBAHAN 2: Tambahkan nomor urut */}
          <Text fw={500} c="dimmed" w={20} ta="center">
            {displayIndex}
          </Text>

          <Avatar color="teal" radius="xl">
            {student.initials}
          </Avatar>

          {/* PERUBAHAN 3: Tambahkan NIM di bawah nama */}
          <Stack gap={0}>
            <Text fw={500}>{student.name}</Text>
            <Text size="xs" c="dimmed">
              {student.nim || "N/A"}
            </Text>
          </Stack>
        </Group>

        <Group gap="xl">
          <Stack gap={4} align="flex-end" w={200}>
            <Badge color={isCompleted ? "teal" : "blue"} variant="light">
              {student.status}
            </Badge>
            <Progress value={student.progress} color={isCompleted ? "teal" : "blue"} radius="xl" w="100%" />
            <Text size="xs" c="dimmed">
              {isCompleted ? `Completed on ${student.completedAt}` : `${student.progress}%`}
            </Text>
          </Stack>
        </Group>
      </Group>
    </Paper>
  );
}
