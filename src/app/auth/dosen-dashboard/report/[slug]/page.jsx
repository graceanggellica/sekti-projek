"use client";

import { useState, use } from "react";
import { Center, Loader, Stack, Tabs, Text, Title, Paper, Group, Divider } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconBook2, IconVideo, IconChecklist, IconCode, IconMessage2 } from "@tabler/icons-react";

import MaterialsFilterBar from "@/components/dosen-dashboard/materials/filters/MaterialsFilterBar";
import StudentProgressList from "@/components/dosen-dashboard/materials/StudentProgressList";
import MaterialsCharts from "@/components/dosen-dashboard/materials/MaterialsCharts";
import QuizFilterBar from "@/components/dosen-dashboard/quizzes/QuizFilterBar";
import QuizProgressList from "@/components/dosen-dashboard/quizzes/QuizProgressList";
import QuizCharts from "@/components/dosen-dashboard/quizzes/QuizCharts";

import { useMaterialStudents } from "@/hooks/dosenDashboard/useMaterialStudents";
import { useMaterialCharts } from "@/hooks/dosenDashboard/useMaterialCharts";
import { useQuizProgress } from "@/hooks/dosenDashboard/useQuizProgress";
import { useQuizChartsData } from "@/hooks/dosenDashboard/useQuizChartsData";

import VideoTabContent from "@/components/dosen-dashboard/videos/VideoTabContent";
import FeedbackTabContent from "@/components/dosen-dashboard/feedbacks/FeedbackTabContent";
import CodingTaskTabContent from "@/components/dosen-dashboard/coding-task/CodingTaskTabContent";

const applyStudentFilters = (students, classFilter, statusFilter, searchQuery) => {
  const query = searchQuery.trim().toLowerCase();

  return students
    .filter((student) => (classFilter === "ALL" ? true : student.kelas === classFilter))
    .filter((student) => (statusFilter === "ALL" ? true : student.status === statusFilter))
    .filter((student) => (query.length === 0 ? true : student.name?.toLowerCase().includes(query)));
};

function MaterialsTabContent({ students }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");

  const filteredStudents = applyStudentFilters(students, classFilter, statusFilter, searchQuery);
  const { classAggregates, totalCompletion } = useMaterialCharts(students);

  return (
    <Stack gap="lg">
      <MaterialsFilterBar
        classFilter={classFilter}
        onClassFilterChange={setClassFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === "list" ? <StudentProgressList students={filteredStudents} /> : <MaterialsCharts classAggregates={classAggregates} totalCompletion={totalCompletion} />}
    </Stack>
  );
}

const quizStatusFilters = ["ALL", "PASSED", "FAILED", "IN_PROGRESS", "NOT_STARTED"];

function applyQuizFilters(students, { classFilter, statusFilter, searchQuery }) {
  const query = searchQuery.trim().toLowerCase();
  return students
    .filter((student) => (classFilter === "ALL" ? true : student.kelas === classFilter))
    .filter((student) => (quizStatusFilters.includes(statusFilter) ? statusFilter === "ALL" || student.status === statusFilter : true))
    .filter((student) => (query ? student.name?.toLowerCase().includes(query) : true));
}

function QuizTabContent({ slug }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");

  const { quiz, students, statistics, loading, error } = useQuizProgress(slug);
  const { classAggregates, statusBreakdown } = useQuizChartsData(students);

  const filteredStudents = applyQuizFilters(students, {
    classFilter,
    statusFilter,
    searchQuery,
  });

  if (loading) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  if (error) {
    return (
      <Text c="red" size="sm">
        Error: {error}
      </Text>
    );
  }

  return (
    <Stack gap="lg">
      {quiz && (
        <Paper withBorder radius="lg" p="lg" shadow="sm">
          <Stack gap="xs">
            <Group justify="space-between" align="flex-start" wrap>
              <div>
                <Text fw={700}>{quiz.title}</Text>
                {quiz.description && (
                  <Text size="sm" c="dimmed">
                    {quiz.description}
                  </Text>
                )}
              </div>
              <Stack align="flex-end" gap={2}>
                {quiz.dueAt && (
                  <Text size="xs" c="dimmed">
                    Tenggat: {new Date(quiz.dueAt).toLocaleString("id-ID")}
                  </Text>
                )}
                {quiz.passingScore != null && (
                  <Text size="xs" c="teal">
                    Nilai minimum lulus: {quiz.passingScore}
                  </Text>
                )}
              </Stack>
            </Group>

            {statistics && (
              <>
                <Divider my="xs" />
                <Group gap="lg" wrap>
                  <Text size="sm">Rata-rata skor: {statistics.averageScore ?? "-"}</Text>
                  <Text size="sm">Kelulusan: {statistics.completionRate ?? "-"}%</Text>
                  <Text size="sm">Lulus: {statistics.passed ?? 0}</Text>
                  <Text size="sm">Tidak lulus: {statistics.failed ?? 0}</Text>
                </Group>
              </>
            )}
          </Stack>
        </Paper>
      )}

      <QuizFilterBar
        classFilter={classFilter}
        onClassFilterChange={setClassFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {viewMode === "chart" ? (
        <QuizCharts classAggregates={classAggregates} statusBreakdown={statusBreakdown} />
      ) : viewMode === "score" ? (
        <QuizCharts classAggregates={classAggregates} statusBreakdown={statusBreakdown} />
      ) : viewMode === "activity" ? (
        <QuizProgressList students={filteredStudents.filter((student) => student.status === "NOT_STARTED")} />
      ) : (
        <QuizProgressList students={filteredStudents} />
      )}
    </Stack>
  );
}

export default function MaterialDetailPage({ params }) {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const { slug } = use(params);

  const { material, students, loading, error } = useMaterialStudents(slug);

  if (loading) {
    return (
      <Center style={{ height: "500px" }}>
        <Loader />
      </Center>
    );
  }

  if (error) {
    return <Text c="red">Error: {error}</Text>;
  }

  return (
    <Stack gap="md">
      {/* <Title order={2}>{material?.title}</Title> */}

      <Tabs defaultValue="materials">
        <Tabs.List>
          <Tabs.Tab value="materials" leftSection={<IconBook2 size={16} />} title="Materials">
            {!isMobile && "Materials"}
          </Tabs.Tab>
          <Tabs.Tab value="quiz" leftSection={<IconChecklist size={16} />} title="Quiz">
            {!isMobile && "Quiz"}
          </Tabs.Tab>
          <Tabs.Tab value="videos" leftSection={<IconVideo size={16} />} title="Videos">
            {!isMobile && "Videos"}
          </Tabs.Tab>
          <Tabs.Tab value="coding_task" leftSection={<IconCode size={16} />} title="Coding Task">
            {!isMobile && "Coding Task"}
          </Tabs.Tab>
          <Tabs.Tab value="feedback" leftSection={<IconMessage2 size={16} />} title="Feedback">
            {!isMobile && "Feedback"}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="materials" pt="md">
          <MaterialsTabContent students={students} />
        </Tabs.Panel>

        <Tabs.Panel value="quiz" pt="md">
          <QuizTabContent slug={slug} />
        </Tabs.Panel>

        <Tabs.Panel value="videos" pt="md">
          <VideoTabContent slug={slug} />
        </Tabs.Panel>

        <Tabs.Panel value="coding_task" pt="md">
          <CodingTaskTabContent slug={slug} />
        </Tabs.Panel>

        <Tabs.Panel value="feedback" pt="md">
          <FeedbackTabContent slug={slug} />
        </Tabs.Panel>
      </Tabs>
    </Stack>

  );
}
