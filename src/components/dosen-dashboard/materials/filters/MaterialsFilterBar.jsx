"use client";

import { Group, SegmentedControl, Stack, Text, TextInput } from "@mantine/core";
import { IconChartBar, IconListDetails, IconSearch } from "@tabler/icons-react";
import { useMediaQuery } from "@mantine/hooks";

const MaterialsFilterBar = ({ classFilter, onClassFilterChange, statusFilter, onStatusFilterChange, searchQuery, onSearchQueryChange, viewMode, onViewModeChange }) => {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const showFilters = viewMode === "list";

  // Komponen kecil untuk toggle view (icon-only di mobile)
  const ViewToggle = (
    <SegmentedControl
      w={isMobile ? 120 : 200}
      size="sm"
      fullWidth={isMobile}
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

  // Search input
  const SearchBox = (
    <TextInput
      value={searchQuery}
      onChange={(e) => onSearchQueryChange(e.currentTarget.value)}
      placeholder="Cari mahasiswa..."
      leftSection={<IconSearch size={16} stroke={1.6} />}
      radius="md"
      aria-label="Cari mahasiswa"
      // Lebar fleksibel:  clamp agar enak di md/lg, full di mobile
      style={{ width: isMobile ? "100%" : "clamp(180px, 20vw, 300px)" }}
    />
  );

  return (
    <Stack gap={isMobile ? "sm" : "md"}>
      {isMobile ? (
        // ========== Mobile: bertumpuk ==========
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

              <SegmentedControl
                size="sm"
                fullWidth
                value={statusFilter}
                onChange={onStatusFilterChange}
                aria-label="Filter status"
                data={[
                  { label: "Semua", value: "ALL" },
                  { label: "Selesai", value: "COMPLETED" },
                  { label: "Jalan", value: "IN_PROGRESS" },
                ]}
              />
            </Group>
          )}

          <Group gap="sm" wrap align="stretch">
            {SearchBox}
          </Group>
        </>
      ) : (
        // ========== MD/LG: satu baris ==========
        <Group gap="sm" wrap="wrap" align="center" justify="space-between">
          {/* Kiri: view toggle + (opsional) filters */}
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

                <SegmentedControl
                  size="sm"
                  value={statusFilter}
                  onChange={onStatusFilterChange}
                  aria-label="Filter status"
                  data={[
                    { label: "Semua Status", value: "ALL" },
                    { label: "Selesai", value: "COMPLETED" },
                    { label: "Berjalan", value: "IN_PROGRESS" },
                  ]}
                />
              </>
            )}
          </Group>

          {/* Kanan: Search */}
          <Group align="center" style={{ flexShrink: 0 }}>
            {SearchBox}
          </Group>
        </Group>
      )}
    </Stack>
  );
};

export default MaterialsFilterBar;
