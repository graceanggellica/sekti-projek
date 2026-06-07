import { useState } from "react";
import { Center, Loader, Stack, Text, Paper, Group, Divider, Title } from "@mantine/core";

import { useVideoProgress } from "@/hooks/dosenDashboard/useVideoProgress"; // Sesuaikan path
import { useVideoChartsData } from "@/hooks/dosenDashboard/useVideoChartsData"; // Sesuaikan path

import VideoFilterBar from "./VideoFilterBar"; // Sesuaikan path
import VideoProgressList from "./VideoProgressList"; // Sesuaikan path
import VideoCharts from "./VideoCharts"; // Sesuaikan path

const applyVideoFilters = (students, { classFilter, statusFilter, searchQuery }) => {
  const query = searchQuery.trim().toLowerCase();
  return students
    .filter((student) => classFilter === "ALL" || student.kelas === classFilter)
    .filter((student) => statusFilter === "ALL" || student.status === statusFilter)
    .filter((student) => !query || student.name?.toLowerCase().includes(query));
};

export default function VideoTabContent({ slug }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");

  const { video, students, statistics, loading, error } = useVideoProgress(slug);
  const { classAggregates, statusBreakdown } = useVideoChartsData(students);

  const filteredStudents = applyVideoFilters(students, { classFilter, statusFilter, searchQuery });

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
      {video && (
        <Paper withBorder radius="md" p="lg">
          <Group justify="space-between">
            <div>
              <Title order={4}>{video.title}</Title>
              <Text size="sm" c="dimmed">
                {video.description}
              </Text>
            </div>
            {statistics && (
              <Group>
                <Text size="sm">
                  Penyelesaian: <strong>{statistics.averageCompletion}%</strong>
                </Text>
                <Text size="sm">
                  Selesai: <strong>{statistics.completed}</strong>
                </Text>
                <Text size="sm">
                  Proses: <strong>{statistics.inProgress}</strong>
                </Text>
                <Text size="sm">
                  Belum Mulai: <strong>{statistics.notStarted}</strong>
                </Text>
              </Group>
            )}
          </Group>
        </Paper>
      )}

      <VideoFilterBar
        classFilter={classFilter}
        onClassFilterChange={setClassFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        // Anda mungkin perlu mendapatkan daftar kelas dari data students secara dinamis
        classOptions={["ALL", ...Array.from(new Set(students.map((s) => s.kelas)))]}
      />

      {viewMode === "list" ? <VideoProgressList students={filteredStudents} /> : <VideoCharts classAggregates={classAggregates} statusBreakdown={statusBreakdown} />}
    </Stack>
  );
}
