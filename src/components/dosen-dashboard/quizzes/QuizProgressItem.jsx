"use client";

import { Badge, Grid, Group, Paper, Progress, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

const statusColors = {
  PASSED: "teal",
  FAILED: "red",
  IN_PROGRESS: "blue",
  NOT_STARTED: "gray",
};

const statusLabels = {
  PASSED: "Lulus",
  FAILED: "Tidak Lulus",
  IN_PROGRESS: "Sedang Mengerjakan",
  NOT_STARTED: "Belum Mulai",
};

const QuizProgressItem = ({ student, index }) => {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const statusColor = statusColors[student.status] || "gray";

  return (
    <Paper withBorder radius="lg" p={isMobile ? "md" : "lg"}>
      <Stack gap={isMobile ? "md" : "lg"}>
        <Grid gutter={isMobile ? "sm" : "md"} align="center">
          <Grid.Col span={{ base: 12, sm: 8 }}>
            <Group gap="md" align={isMobile ? "flex-start" : "center"} wrap="wrap">
              <Text fw={600} c="dimmed" miw={28} ta="center">
                {typeof index === "number" ? index + 1 : "-"}
              </Text>

              <Stack gap={2}>
                <Text fw={600} size={isMobile ? "sm" : "md"}>
                  {student.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {student.nim || "N/A"} • {student.kelas || "Kelas ?"}
                </Text>
              </Stack>
            </Group>
          </Grid.Col>

          <Grid.Col span={{ base: 12, sm: 4 }}>
            <Stack gap={6} align={isMobile ? "flex-start" : "flex-end"}>
              <Badge color={statusColor} radius="xl" variant="light">
                {statusLabels[student.status] || student.status}
              </Badge>
              <Group gap="xs">
                <Text size="sm" fw={600}>
                  Skor:
                </Text>
                <Text size="sm" c={student.score >= (student.passingScore ?? 0) ? "teal" : "dark.5"}>
                  {student.score != null ? `${student.score}` : "-"}
                </Text>
              </Group>
              <Group gap="xs" c="dimmed">
                <Text size="xs">Percobaan:</Text>
                <Text size="xs" fw={500}>
                  {student.attempts ?? 0}
                </Text>
              </Group>
            </Stack>
          </Grid.Col>
        </Grid>

        <Stack gap={6}>
          <Group justify="space-between">
            <Text size="xs" c="dark.5">
              Jawaban benar
            </Text>
            <Text size="xs" fw={600}>
              {student.correctCount ?? 0}/{student.totalQuestions ?? "-"}
            </Text>
          </Group>
          <Progress
            value={student.totalQuestions ? ((student.correctCount ?? 0) / student.totalQuestions) * 100 : 0}
            radius="xl"
            color={statusColor}
          />
          <Group justify="space-between" c="dimmed">
            <Text size="xs">
              Terakhir mencoba: {student.lastAttemptAt ? new Date(student.lastAttemptAt).toLocaleString("id-ID") : "-"}
            </Text>
            <Text size="xs">Waktu: {student.timeSpentMinutes ?? 0} menit</Text>
          </Group>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default QuizProgressItem;
