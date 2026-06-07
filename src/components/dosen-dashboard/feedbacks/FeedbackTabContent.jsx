// FeedbackTabContent.jsx
import { useState } from "react";
import { Center, Loader, Stack, Text, Paper, Group, Title, SegmentedControl } from "@mantine/core";
import { IconLayoutList, IconChartBar } from "@tabler/icons-react";

import { useFeedbackProgress } from "@/hooks/dosenDashboard/useFeedbackProgress";
import { useFeedbackChartsData } from "@/hooks/dosenDashboard/useFeedbackChartsData";

import FeedbackFilterBar from "./FeedbackFilterBar";
import FeedbackProgressList from "./FeedbackProgressList";
import FeedbackChart from "./FeedbackChart";

// Terima 'studentData' sebagai argumen
const applyFeedbackFilters = (studentData, { classFilter, statusFilter, searchQuery }) => {
  const query = searchQuery.trim().toLowerCase();
  return studentData
    .filter((data) => !classFilter || classFilter === "ALL" || data.student.kelas === classFilter)
    .filter((data) => !statusFilter || statusFilter === "ALL" || data.status === statusFilter)
    .filter((data) => !query || data.student.name?.toLowerCase().includes(query) || data.note?.toLowerCase().includes(query));
};

export default function FeedbackTabContent({ slug }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL"); // State untuk filter status
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("list");

  // Nama state dari hook sudah benar: 'studentData'
  const { week, studentData, statistics, loading, error } = useFeedbackProgress(slug);
  const { submissionsByClass, statusBreakdown } = useFeedbackChartsData(studentData);

  const filteredData = applyFeedbackFilters(studentData, { classFilter, statusFilter, searchQuery });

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

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <Title order={4}>{week?.title} - Feedback</Title>
        <SegmentedControl
          value={viewMode}
          onChange={setViewMode}
          data={[
            { label: <IconLayoutList size={16} />, value: "list" },
            { label: <IconChartBar size={16} />, value: "chart" },
          ]}
        />
      </Group>

      {statistics && (
        <Paper withBorder p="sm" radius="md">
          <Group justify="space-around">
            {/* Menggunakan statistik yang lebih lengkap */}
            <Text size="sm">
              Partisipasi:{" "}
              <strong>
                {statistics.totalSubmissions} / {statistics.totalStudents}
              </strong>
            </Text>
            <Text size="sm">
              Dengan Catatan: <strong>{statistics.submissionsWithNotes}</strong>
            </Text>
            <Text size="sm">
              Dengan Screenshot: <strong>{statistics.submissionsWithScreenshots}</strong>
            </Text>
          </Group>
        </Paper>
      )}

      {viewMode === "list" && (
        <FeedbackFilterBar
          classFilter={classFilter}
          onClassFilterChange={setClassFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter} // Tambahkan ini
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          classOptions={["ALL", ...Array.from(new Set(studentData.map((d) => d.student.kelas)))]}
        />
      )}

      {viewMode === "list" ? (
        // *** FIX UTAMA ADA DI SINI ***
        // Kirim 'filteredData' ke komponen list
        <FeedbackProgressList studentData={filteredData} />
      ) : (
        <FeedbackChart submissionsByClass={submissionsByClass} statusBreakdown={statusBreakdown} />
      )}
    </Stack>
  );
}
