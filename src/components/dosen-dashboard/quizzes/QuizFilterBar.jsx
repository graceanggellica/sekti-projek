"use client";

import { Group, SegmentedControl, Stack, Text, TextInput } from "@mantine/core";
import { IconChartBar, IconListDetails, IconMedal, IconAlertTriangle, IconSearch } from "@tabler/icons-react";
import { useMediaQuery } from "@mantine/hooks";

const statusOptions = [
  { label: "Semua", value: "ALL" },
  { label: "Lulus", value: "PASSED" },
  { label: "Tidak Lulus", value: "FAILED" },
  { label: "Berjalan", value: "IN_PROGRESS" },
  { label: "Belum Mulai", value: "NOT_STARTED" },
];

const QuizFilterBar = ({ classFilter, onClassFilterChange, statusFilter, onStatusFilterChange, searchQuery, onSearchQueryChange, viewMode, onViewModeChange }) => {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const showFilters = viewMode === "list" || viewMode === "activity";

  const ViewToggle = (
    <SegmentedControl
      w={isMobile ? "100%" : 260}
      size="sm"
      value={viewMode}
      onChange={onViewModeChange}
      aria-label="Pilih tampilan"
      data={[
        {
          value: "list",
          label: (
            <Group gap={6} justify="center">
              <IconListDetails size={16} />
              {!isMobile && <Text size="sm">List</Text>}
            </Group>
          ),
        },
        {
          value: "chart",
          label: (
            <Group gap={6} justify="center">
              <IconChartBar size={16} />
              {!isMobile && <Text size="sm">Chart</Text>}
            </Group>
          ),
        },
      ]}
    />
  );

  const SearchBox = (
    <TextInput
      value={searchQuery}
      onChange={(event) => onSearchQueryChange(event.currentTarget.value)}
      placeholder="Cari mahasiswa..."
      leftSection={<IconSearch size={16} stroke={1.6} />}
      radius="md"
      aria-label="Cari mahasiswa"
      style={{ width: isMobile ? "100%" : "clamp(220px, 24vw, 360px)" }}
    />
  );

  return (
    <Stack gap={isMobile ? "sm" : "md"}>
      {isMobile ? (
        <>
          <Group gap="sm" wrap align="stretch">
            {ViewToggle}
          </Group>

          {showFilters && (
            <Group gap="sm" wrap align="stretch">
              <SegmentedControl
                size="sm"
                fullWidth
                value={classFilter}
                onChange={onClassFilterChange}
                aria-label="Filter kelas"
                data={[
                  { label: "ALL", value: "ALL" },
                  { label: "DS", value: "DS" },
                  { label: "IT", value: "IT" },
                ]}
              />

              <SegmentedControl size="sm" fullWidth value={statusFilter} onChange={onStatusFilterChange} aria-label="Filter status" data={statusOptions} />
            </Group>
          )}

          <Group gap="sm" wrap align="stretch">
            {SearchBox}
          </Group>
        </>
      ) : (
        <Group gap="sm" wrap="wrap" align="center" justify="space-between">
          <Group gap="sm" wrap="wrap" align="stretch" style={{ flex: 1, minWidth: 0 }}>
            {ViewToggle}

            {showFilters && (
              <>
                <SegmentedControl
                  size="sm"
                  value={classFilter}
                  onChange={onClassFilterChange}
                  aria-label="Filter kelas"
                  data={[
                    { label: "ALL", value: "ALL" },
                    { label: "DS", value: "DS" },
                    { label: "IT", value: "IT" },
                  ]}
                />

                <SegmentedControl size="sm" value={statusFilter} onChange={onStatusFilterChange} aria-label="Filter status" data={statusOptions} />
              </>
            )}
          </Group>

          <Group align="center" style={{ flexShrink: 0 }}>
            {SearchBox}
          </Group>
        </Group>
      )}
    </Stack>
  );
};

export default QuizFilterBar;
