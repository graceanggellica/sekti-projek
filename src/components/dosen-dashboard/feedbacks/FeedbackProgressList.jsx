// FeedbackProgressList.jsx
import { Stack, Text, Center } from "@mantine/core";
import FeedbackProgressItem from "./FeedbackProgressItem";

// Terima prop 'studentData'
export default function FeedbackProgressList({ studentData }) {
  if (!studentData || studentData.length === 0) {
    return (
      <Center py="xl">
        <Text c="dimmed">Tidak ada data mahasiswa untuk ditampilkan.</Text>
      </Center>
    );
  }

  return (
    <Stack>
      {/* Map dari studentData */}
      {studentData.map((data) => (
        // Kirim seluruh objek 'data' ke item
        <FeedbackProgressItem key={data.student.id} data={data} />
      ))}
    </Stack>
  );
}
