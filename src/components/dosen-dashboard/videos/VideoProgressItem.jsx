import { Avatar, Group, Progress, Stack, Text, Tooltip } from "@mantine/core";
import { IconCircleCheckFilled, IconCircleDashed, IconPlayerPlayFilled } from "@tabler/icons-react";

const statusConfig = {
  COMPLETED: {
    icon: <IconCircleCheckFilled size={18} style={{ color: "var(--mantine-color-teal-6)" }} />,
    label: "Selesai",
  },
  IN_PROGRESS: {
    icon: <IconPlayerPlayFilled size={18} style={{ color: "var(--mantine-color-blue-6)" }} />,
    label: "Sedang ditonton",
  },
  NOT_STARTED: {
    icon: <IconCircleDashed size={18} style={{ color: "var(--mantine-color-gray-5)" }} />,
    label: "Belum mulai",
  },
};

const formatTime = (totalSeconds) => {
  if (totalSeconds === null || totalSeconds === undefined) return "N/A";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((v) => (v < 10 ? "0" + v : v))
    .filter((v, i) => v !== "00" || i > 0)
    .join(":");
};

export default function VideoProgressItem({ student }) {
  const { name, nim, kelas, status, watchPercentage, lastWatchedAt, timeWatchedSec } = student;
  const config = statusConfig[status] || statusConfig.NOT_STARTED;

  const lastWatchedDate = lastWatchedAt ? new Date(lastWatchedAt).toLocaleString("id-ID") : "Belum ada aktivitas";

  return (
    <Group justify="space-between" wrap="nowrap" gap="lg">
      <Group gap="sm">
        <Avatar name={name} color="initials" radius="xl" />
        <Stack gap={0}>
          <Text size="sm" fw={500}>
            {name || "Unknown User"}
          </Text>
          <Text size="xs" c="dimmed">
            {nim} • {kelas}
          </Text>
        </Stack>
      </Group>

      <Group gap="xl" justify="flex-end" wrap="nowrap" style={{ flex: 1, minWidth: "250px" }}>
        <Stack gap={2} align="flex-end" style={{ minWidth: "120px" }}>
          <Tooltip label={`Terakhir ditonton: ${lastWatchedDate}`} withArrow>
            <Group gap={4}>
              {config.icon}
              <Text size="xs" c="dimmed">
                {config.label}
              </Text>
            </Group>
          </Tooltip>
          <Text size="xs" c="dimmed">
            Durasi: {formatTime(timeWatchedSec)}
          </Text>
        </Stack>
        <Progress.Root size="xl" radius="xl" style={{ flex: 1, maxWidth: "200px" }}>
          <Tooltip label={`${watchPercentage}% ditonton`}>
            <Progress.Section value={watchPercentage} color={status === "COMPLETED" ? "teal" : "blue"}>
              <Progress.Label>{watchPercentage}%</Progress.Label>
            </Progress.Section>
          </Tooltip>
        </Progress.Root>
      </Group>
    </Group>
  );
}
