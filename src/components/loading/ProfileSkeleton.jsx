// src/components/loading/ProfileSkeleton.jsx
"use client";
import { Paper, Skeleton, Stack, Group, Flex, Box } from "@mantine/core";

export default function ProfileSkeleton() {
  return (
    <Box>
      <Flex gap="xl" direction={{ base: "column", md: "row" }} mb="xl">
        <Box w={{ base: "100%", md: "33.333333%" }}>
          <Paper p="xl" shadow="sm" radius="lg" withBorder>
            <Stack align="center" gap="md">
              <Skeleton height={112} circle />
              <Stack gap={6} align="center" w="100%">
                <Skeleton height={16} width={180} radius="xl" />
                <Skeleton height={12} width={140} radius="xl" />
              </Stack>
              <Skeleton height={36} width="100%" radius="md" />
            </Stack>
          </Paper>
        </Box>

        <Box w={{ base: "100%", md: "66.666667%" }} style={{ flex: 1 }}>
          <Stack>
            <Paper p="lg" shadow="sm" radius="lg" withBorder>
              <Skeleton height={18} width={160} mb="sm" />
              <Group grow>
                <Stack gap="sm">
                  <Skeleton height={14} width={220} />
                  <Skeleton height={14} width={160} />
                  <Skeleton height={14} width={120} />
                </Stack>
                <Stack gap="sm">
                  <Skeleton height={14} width={140} />
                  <Skeleton height={14} width={200} />
                  <Skeleton height={14} width={160} />
                </Stack>
              </Group>
            </Paper>

            <Paper p="lg" shadow="sm" radius="lg" withBorder>
              <Skeleton height={18} width={120} mb="sm" />
              <Group grow>
                <Skeleton height={14} width={220} />
                <Skeleton height={14} width={160} />
              </Group>
            </Paper>
          </Stack>
        </Box>
      </Flex>
      
      <Group justify="center">
        <Skeleton height={36} width={140} radius="md" />
      </Group>
    </Box>
  );
}

