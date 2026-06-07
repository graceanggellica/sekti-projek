import { Stack, Paper, Text, Center } from "@mantine/core";
import CodingTaskProgressItem from "./CodingTaskProgressItem"; // Sesuaikan path

export default function CodingTaskProgressList({ studentProgress, questions }) {
  if (!studentProgress || studentProgress.length === 0) {
    return (
      <Center py="xl">
        <Text c="dimmed">Tidak ada data progres untuk ditampilkan.</Text>
      </Center>
    );
  }

  return (
    <Paper withBorder p="md" radius="md">
      <Stack>
        {studentProgress.map((progress) => (
          <CodingTaskProgressItem key={progress.student.id} progress={progress} questions={questions} />
        ))}
      </Stack>
    </Paper>
  );
}
