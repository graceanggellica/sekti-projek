"use client";

import { Center, Stack, Text } from "@mantine/core";
import QuizProgressItem from "@/components/dosen-dashboard/quizzes/QuizProgressItem";

const QuizProgressList = ({ students = [] }) => {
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
        <QuizProgressItem key={`quiz-student-${index}-${student.studentId || student.name}`} student={student} index={index} />
      ))}
    </Stack>
  );
};

export default QuizProgressList;
