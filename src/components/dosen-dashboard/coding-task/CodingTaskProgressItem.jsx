import { Avatar, Group, Stack, Text, Progress, Tooltip, Badge } from "@mantine/core";
import { IconCircleCheckFilled, IconPlayerPlayFilled, IconCircleDashed } from "@tabler/icons-react";

const statusConfig = {
  COMPLETED: {
    icon: <IconCircleCheckFilled size={18} style={{ color: "var(--mantine-color-teal-6)" }} />,
    label: "Selesai",
    color: "teal",
  },
  IN_PROGRESS: {
    icon: <IconPlayerPlayFilled size={18} style={{ color: "var(--mantine-color-blue-6)" }} />,
    label: "Dikerjakan",
    color: "blue",
  },
  NOT_STARTED: {
    icon: <IconCircleDashed size={18} style={{ color: "var(--mantine-color-gray-5)" }} />,
    label: "Belum Mulai",
    color: "gray",
  },
};

const questionStatusConfig = {
  GRADED: { color: "green", label: "Dinilai" },
  SUBMITTED: { color: "blue", label: "Terkumpul" },
  DRAFT: { color: "yellow", label: "Draft" },
  NOT_SUBMITTED: { color: "gray", label: "Kosong" },
};

export default function CodingTaskProgressItem({ progress, questions }) {
  const { student, overallStatus, completionPercentage, submissions } = progress;
  const config = statusConfig[overallStatus] || statusConfig.NOT_STARTED;

  return (
    <Group justify="space-between" wrap="nowrap" gap="lg" align="flex-start">
      {/* Kolom Info Mahasiswa */}
      <Group gap="sm" style={{ minWidth: "250px" }}>
        <Avatar name={student.name} color="initials" radius="xl" />
        <Stack gap={0}>
          <Text size="sm" fw={500}>
            {student.name || "Unknown User"}
          </Text>
          <Text size="xs" c="dimmed">
            {student.nim} • {student.kelas}
          </Text>
          <Badge mt={4} variant="light" color={config.color} size="sm">
            {config.label}
          </Badge>
        </Stack>
      </Group>

      {/* Kolom Progres & Detail Soal */}
      <Stack gap="xs" style={{ flex: 1 }}>
        <Progress.Root size="xl" radius="xl">
          <Tooltip label={`Penyelesaian: ${completionPercentage}%`}>
            <Progress.Section value={completionPercentage} color={config.color}>
              <Progress.Label>{completionPercentage}%</Progress.Label>
            </Progress.Section>
          </Tooltip>
        </Progress.Root>

        {/* Detail progres per soal */}
        <Group gap="xs" mt={4} wrap="wrap">
          {submissions.map((sub, index) => {
            const qConfig = questionStatusConfig[sub.status] || questionStatusConfig.NOT_SUBMITTED;
            const questionTitle = questions.find((q) => q.id === sub.questionId)?.title || `Soal ${index + 1}`;
            return (
              <Tooltip key={sub.questionId} label={`${questionTitle}: ${qConfig.label}`} withArrow>
                <Badge variant="dot" color={qConfig.color} radius="sm">
                  {`S${index + 1}`}
                </Badge>
              </Tooltip>
            );
          })}
        </Group>
      </Stack>
    </Group>
  );
}
