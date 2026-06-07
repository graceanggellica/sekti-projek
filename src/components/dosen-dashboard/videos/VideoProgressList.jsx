import { Stack, Paper, Text, Center } from "@mantine/core";
import VideoProgressItem from "./VideoProgressItem"; // Sesuaikan path jika perlu

export default function VideoProgressList({ students }) {
  if (!students || students.length === 0) {
    return (
      <Center py="xl">
        <Text c="dimmed">Tidak ada data mahasiswa untuk ditampilkan.</Text>
      </Center>
    );
  }

  return (
    <Paper withBorder p="md" radius="md">
      <Stack>
        {students.map((student) => (
          <VideoProgressItem key={student.studentId} student={student} />
        ))}
      </Stack>
    </Paper>
  );
}
