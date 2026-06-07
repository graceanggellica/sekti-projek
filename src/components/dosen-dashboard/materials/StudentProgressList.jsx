"use client";

import { Center, Stack, Text } from "@mantine/core";
import StudentProgressItem from "@/components/dosen-dashboard/materials/StudentProgressItem";

const StudentProgressList = ({ students = [] }) => {
  if (students.length === 0) {
    return (
      <Center py="xl">
        <Text c="dimmed">Tidak ada data mahasiswa untuk filter ini.</Text>
      </Center>
    );
  }

  return (
    <Stack gap="sm">
      {students.map((student, index) => (
        <StudentProgressItem
          key={`student-${index}-${student.name}`}
          student={student}
          index={index}
        />
      ))}
    </Stack>
  );
};

export default StudentProgressList;
