import { Grid, Select, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";

export default function FeedbackFilterBar({ classFilter, onClassFilterChange, searchQuery, onSearchQueryChange, classOptions = ["ALL", "DS", "IT"] }) {
  return (
    <Grid align="center">
      <Grid.Col span={{ base: 12, md: 8 }}>
        <TextInput placeholder="Cari nama mahasiswa atau isi feedback..." leftSection={<IconSearch size={16} />} value={searchQuery} onChange={(event) => onSearchQueryChange(event.currentTarget.value)} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Select placeholder="Filter berdasarkan kelas" data={classOptions} value={classFilter} onChange={onClassFilterChange} clearable />
      </Grid.Col>
    </Grid>
  );
}
