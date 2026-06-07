import { useState } from "react";
import { Center, Loader, Stack, Text, Paper, Group, Title, Accordion } from "@mantine/core";
import { useCodingTaskProgress } from "@/hooks/dosenDashboard/useCodingTaskProgress"; // Sesuaikan path
import { useCodingTaskChartsData } from "@/hooks/dosenDashboard/useCodingTaskChartsData"; // Sesuaikan path

import CodingTaskFilterBar from "./CodingTaskFilterBar"; // Sesuaikan path
import CodingTaskProgressList from "./CodingTaskProgressList"; // Sesuaikan path
import CodingTaskChart from "./CodingTaskChart"; // Sesuaikan path

const applyCodingTaskFilters = (progress, { classFilter, statusFilter, searchQuery }) => {
  const query = searchQuery.trim().toLowerCase();
  return progress
    .filter((p) => classFilter === "ALL" || (p.student.kelas || "Tanpa Grup") === classFilter)
    .filter((p) => statusFilter === "ALL" || p.overallStatus === statusFilter)
    .filter((p) => !query || p.student.name?.toLowerCase().includes(query));
};

export default function CodingTaskTabContent({ slug }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");

  const { taskDefinition, studentProgress, statistics, loading, error } = useCodingTaskProgress(slug);
  const { progressByClass, statusBreakdown } = useCodingTaskChartsData(studentProgress);

  const filteredProgress = applyCodingTaskFilters(studentProgress, { classFilter, statusFilter, searchQuery });

  if (loading)
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  if (error)
    return (
      <Text c="red" size="sm">
        Error: {error}
      </Text>
    );
  if (!taskDefinition)
    return (
      <Center py="xl">
        <Text c="dimmed">Tidak ada tugas koding untuk minggu ini.</Text>
      </Center>
    );

  return (
    <Stack gap="lg">
      <Paper withBorder p="lg" radius="md">
        <Title order={4}>{taskDefinition.title}</Title>
        <Text size="sm" c="dimmed">
          {taskDefinition.description}
        </Text>
        <Accordion mt="md">
          <Accordion.Item value="questions">
            <Accordion.Control>Lihat Daftar Soal ({taskDefinition.questions.length})</Accordion.Control>
            <Accordion.Panel>
              <Stack gap="xs">
                {taskDefinition.questions.map((q) => (
                  <Text key={q.id} size="sm">
                    {q.order}. {q.title} ({q.className || "Semua Kelas"})
                  </Text>
                ))}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Paper>

      <CodingTaskFilterBar
        classFilter={classFilter}
        onClassFilterChange={setClassFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        classOptions={["ALL", ...Array.from(new Set(studentProgress.map((p) => p.student.kelas || "Tanpa Grup")))]}
      />

      {viewMode === "list" ? <CodingTaskProgressList studentProgress={filteredProgress} questions={taskDefinition.questions} /> : <CodingTaskChart progressByClass={progressByClass} statusBreakdown={statusBreakdown} />}
    </Stack>
  );
}
