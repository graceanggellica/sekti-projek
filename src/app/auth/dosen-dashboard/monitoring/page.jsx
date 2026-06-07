// src/app/dosen-dashboard/monitoring/page.jsx
"use client";
import { Grid, Card, Text, Title, Group, Avatar, Progress, Button, Container, SimpleGrid, Paper, Badge, Box, ActionIcon } from "@mantine/core";
import { IconChartBar, IconBook, IconUser, IconArrowLeft, IconEye } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function MonitoringMahasiswa() {
  const router = useRouter();

  const mahasiswaData = [
    { name: "John Doe", nim: "123456789", kelas: "IF-45-01", progress: 80 },
    { name: "Nadya", nim: "123456789", kelas: "IF-45-01", progress: 50 },
    { name: "Lukman", nim: "123456789", kelas: "IF-45-02", progress: 75 },
    { name: "Afrizal", nim: "123456789", kelas: "IF-45-03", progress: 75 },
    { name: "Khalisa", nim: "123456789", kelas: "IF-45-04", progress: 75 },
    { name: "Riki", nim: "123456789", kelas: "IF-45-01", progress: 80 },
  ];

  return (
    <Container size="xl" py="md">
      <Title order={2} mb="xl">
        Daftar Mahasiswa
      </Title>

      <Grid>
        {/* Mahasiswa List */}
        <Grid.Col span={8}>
          <SimpleGrid cols={1} spacing="md">
            {mahasiswaData.map((student, index) => (
              <Card key={index} shadow="sm" padding="lg" withBorder>
                <Group justify="space-between">
                  <Box>
                    <Title order={4} mb="xs">
                      {student.name}
                    </Title>
                    <Text size="sm" c="dimmed">
                      NIM: {student.nim}
                    </Text>
                    <Text size="sm" c="dimmed">
                      Kelas: {student.kelas}
                    </Text>
                  </Box>

                  <Box style={{ minWidth: "200px" }}>
                    <Group justify="space-between" mb="xs">
                      <Text size="sm">Progress: {student.progress}%</Text>
                      <Button variant="light" size="sm" rightSection={<IconEye size={14} />} color="teal" component={Link} href={`/auth/dosen-dashboard/monitoring/${student.nim}`}>
                        Lihat Detail
                      </Button>
                    </Group>
                    <Progress value={student.progress} size="md" color="teal" />
                  </Box>
                </Group>
              </Card>
            ))}
          </SimpleGrid>

          {/* Semua Mahasiswa Button */}
          <Button fullWidth variant="outline" color="teal" mt="xl" size="lg">
            Semua Mahasiswa
          </Button>
        </Grid.Col>

        {/* Sidebar - Statistics */}
        <Grid.Col span={4}>
          <Card shadow="sm" padding="lg" mb="md">
            <Title order={4} mb="md">
              Statistik Kelas
            </Title>
            <Box mb="md">
              <Text fw={500} mb="xs">
                IF-45-01: 3 mahasiswa
              </Text>
              <Progress value={70} size="sm" color="blue" />
            </Box>
            <Box mb="md">
              <Text fw={500} mb="xs">
                IF-45-02: 1 mahasiswa
              </Text>
              <Progress value={75} size="sm" color="green" />
            </Box>
            <Box mb="md">
              <Text fw={500} mb="xs">
                IF-45-03: 1 mahasiswa
              </Text>
              <Progress value={75} size="sm" color="orange" />
            </Box>
            <Box>
              <Text fw={500} mb="xs">
                IF-45-04: 1 mahasiswa
              </Text>
              <Progress value={75} size="sm" color="violet" />
            </Box>
          </Card>

          <Card shadow="sm" padding="lg">
            <Title order={4} mb="md">
              Rata-rata Progress
            </Title>
            <Title order={1} c="teal.6" ta="center" mb="md">
              72.5%
            </Title>
            <Progress value={72.5} size="xl" color="teal" />
          </Card>
        </Grid.Col>
      </Grid>
    </Container>
  );
}
