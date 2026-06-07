// src/components/loading/TeacherProfileSkeleton.jsx
"use client";
import { Grid, Paper, Skeleton, Stack, Group, Badge } from "@mantine/core";

export default function TeacherProfileSkeleton() {
  return (
    <Grid gutter="xl" align="stretch">
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper p="xl" shadow="sm" radius="lg" withBorder>
          <Stack align="center" gap="md">
            <Skeleton height={112} circle />
            <Stack gap={6} align="center" w="100%">
              <Skeleton height={16} width={200} radius="xl" />
              <Skeleton height={12} width={160} radius="xl" />
              <Skeleton height={22} width={90} radius="sm" />
            </Stack>
            <Skeleton height={36} width="100%" radius="md" />
            <Skeleton height={36} width="100%" radius="md" />
          </Stack>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 8 }}>
        <Stack gap="lg">
          <Paper p="lg" shadow="sm" radius="lg" withBorder>
            <Skeleton height={18} width={160} mb="sm" />
            <Group grow align="flex-start">
              <Stack gap="sm">
                <Skeleton height={14} width={220} />
                <Skeleton height={14} width={140} />
              </Stack>
              <Stack gap="sm">
                <Skeleton height={14} width={160} />
                <Skeleton height={14} width={200} />
              </Stack>
            </Group>
          </Paper>

          <Paper p="lg" shadow="sm" radius="lg" withBorder>
            <Skeleton height={18} width={160} mb="sm" />
            <Stack gap="xs">
              <Skeleton height={28} width={120} radius="sm" />
              <Skeleton height={28} width={140} radius="sm" />
              <Skeleton height={28} width={110} radius="sm" />
            </Stack>
          </Paper>

          <Paper p="lg" shadow="sm" radius="lg" withBorder>
            <Skeleton height={18} width={120} mb="sm" />
            <Group grow>
              <Skeleton height={14} width={220} />
              <Skeleton height={14} width={160} />
            </Group>
          </Paper>
        </Stack>
      </Grid.Col>
    </Grid>
  );
}

