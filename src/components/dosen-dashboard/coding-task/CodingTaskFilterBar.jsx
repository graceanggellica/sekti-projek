import { Grid, Select, TextInput, SegmentedControl } from "@mantine/core";
import { IconLayoutList, IconChartBar, IconSearch } from "@tabler/icons-react";

export default function CodingTaskFilterBar({ classFilter, onClassFilterChange, statusFilter, onStatusFilterChange, searchQuery, onSearchQueryChange, viewMode, onViewModeChange, classOptions = ["ALL"] }) {
  const statusOptions = [
    { value: "ALL", label: "Semua Status" },
    { value: "COMPLETED", label: "Selesai" },
    { value: "IN_PROGRESS", label: "Dikerjakan" },
    { value: "NOT_STARTED", label: "Belum Mulai" },
  ];

  const formattedClassOptions = classOptions
    .filter(Boolean) // Remove nulls or undefined
    .map(opt => ({
      value: opt,
      label: opt === "ALL" ? "Semua Grup" : opt
    }));

  return (
    <Grid align="center">
      <Grid.Col span={{ base: 12, md: 6, lg: 4 }}>
        <TextInput placeholder="Cari nama mahasiswa..." leftSection={<IconSearch size={16} />} value={searchQuery} onChange={(event) => onSearchQueryChange(event.currentTarget.value)} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 6, lg: 2 }}>
        <Select data={formattedClassOptions} value={classFilter} onChange={onClassFilterChange} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 6, lg: 3 }}>
        <Select data={statusOptions} value={statusFilter} onChange={onStatusFilterChange} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 6, lg: 3 }}>
        <SegmentedControl
          fullWidth
          value={viewMode}
          onChange={onViewModeChange}
          data={[
            { label: <IconLayoutList size={16} />, value: "list" },
            { label: <IconChartBar size={16} />, value: "chart" },
          ]}
        />
      </Grid.Col>
    </Grid>
  );
}
