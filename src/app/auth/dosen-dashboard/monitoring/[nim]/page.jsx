// src/app/dosen-dashboard/monitoring/[nim]/page.jsx
'use client';
import { 
  Grid, 
  Card, 
  Text, 
  Title, 
  Group, 
  Avatar, 
  Progress, 
  Button, 
  Container,
  SimpleGrid,
  Paper,
  Badge,
  Box,
  ActionIcon,
  Table
} from '@mantine/core';
import { IconArrowLeft, IconBook, IconChartBar } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';

export default function DetailMonitoring() {
  const router = useRouter();
  const params = useParams();
  const nim = params.nim;

  // Sample data - replace with actual data fetching
  const studentData = {
    name: "John Doe",
    nim: "123456789",
    kelas: "IF-45-01",
    progress: 80,
    materials: [
      { name: "Inheritance", status: "completed", score: 92 },
      { name: "Polymorphism", status: "in-progress", score: 85 },
      { name: "Abstraction", status: "completed", score: 80 }
    ],
    errors: [
      { type: "SyntaxError", count: 15 },
      { type: "TypeError", count: 8 },
      { type: "IndentationError", count: 5 },
      { type: "NameError", count: 3 }
    ],
    performance: [65, 70, 75, 80, 85, 90, 85, 80, 85, 90, 95, 92] // Monthly progress
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <Container size="xl" py="md">
      {/* Header Section */}
      <Group justify="space-between" mb="xl">
        <Group>
          <ActionIcon 
            variant="subtle" 
            size="lg" 
            onClick={() => router.push('/auth/dosen-dashboard/monitoring')}
          >
            <IconArrowLeft size={20} />
          </ActionIcon>
          <Title order={1} c="teal.6">VibesCoding</Title>
        </Group>
        <Group>
          <Button variant="subtle" leftSection={<IconChartBar size={16} />}>
            Monitoring Mahasiswa
          </Button>
          <Group>
            <Avatar radius="xl" />
            <Text>Dosen</Text>
          </Group>
        </Group>
      </Group>

      {/* Student Header */}
      <Card shadow="sm" padding="lg" mb="xl">
        <Title order={2}>{studentData.name}</Title>
        <Text size="lg" c="dimmed">NIM: {studentData.nim}</Text>
        <Text size="sm" c="dimmed">Kelas: {studentData.kelas}</Text>
      </Card>

      <Grid>
        {/* Left Column - Materials and Scores */}
        <Grid.Col span={8}>
          {/* Material yang Dikerjakan */}
          <Card shadow="sm" padding="lg" mb="xl">
            <Title order={3} mb="md">Material yang Dikerjakan</Title>
            <SimpleGrid cols={1}>
              {studentData.materials.map((material, index) => (
                <Paper key={index} p="md" withBorder>
                  <Group justify="space-between">
                    <Box>
                      <Text fw={500}>{material.name}</Text>
                      <Badge 
                        color={material.status === 'completed' ? 'green' : 'blue'}
                        variant="light"
                      >
                        {material.status === 'completed' ? 'Selesai' : 'Dalam Progress'}
                      </Badge>
                    </Box>
                    <Box>
                      <Text fw={500} ta="center">Skor</Text>
                      <Title order={3} c="teal.6" ta="center">{material.score}</Title>
                    </Box>
                  </Group>
                </Paper>
              ))}
            </SimpleGrid>
          </Card>

          {/* Riwayat Skor Kuis */}
          <Card shadow="sm" padding="lg">
            <Title order={3} mb="md">Riwayat Skor Kuis</Title>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Materi</Table.Th>
                  <Table.Th>Skor</Table.Th>
                  <Table.Th>Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {studentData.materials.map((material, index) => (
                  <Table.Tr key={index}>
                    <Table.Td>Kuis {material.name}</Table.Td>
                    <Table.Td>
                      <Badge color={material.score >= 80 ? 'green' : material.score >= 60 ? 'yellow' : 'red'}>
                        {material.score}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={material.status === 'completed' ? 'green' : 'blue'} variant="light">
                        {material.status === 'completed' ? 'Selesai' : 'Progress'}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Group justify="space-between" mt="md">
              <Text fw={500}>Progress Accountant:</Text>
              <Badge color="teal" size="lg">{studentData.progress}%</Badge>
            </Group>
          </Card>
        </Grid.Col>

        {/* Right Column - Performance and Errors */}
        <Grid.Col span={4}>
          {/* Performa Mahasiswa */}
          <Card shadow="sm" padding="lg" mb="xl">
            <Title order={4} mb="md">Performa Mahasiswa</Title>
            <SimpleGrid cols={2} spacing="xs">
              {months.map((month, index) => (
                <Box key={month} ta="center">
                  <Text size="xs" fw={500}>{month}</Text>
                  <Progress 
                    value={studentData.performance[index]} 
                    size="sm" 
                    mt={5}
                    color="teal"
                  />
                </Box>
              ))}
            </SimpleGrid>
          </Card>

          {/* Distribusi Error Coding */}
          <Card shadow="sm" padding="lg">
            <Title order={4} mb="md">Distribusi Error Coding</Title>
            {studentData.errors.map((error, index) => (
              <Box key={error.type} mb="sm">
                <Group justify="space-between">
                  <Text fw={500}>{error.type}</Text>
                  <Badge color="red" variant="light">{error.count} errors</Badge>
                </Group>
                <Progress 
                  value={(error.count / 31) * 100} 
                  size="sm" 
                  mt={5}
                  color="red"
                />
              </Box>
            ))}
          </Card>
        </Grid.Col>
      </Grid>
    </Container>
  );
}