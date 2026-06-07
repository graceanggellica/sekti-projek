// src/components/TopUsersWidget.jsx
"use client";

import { useState, useEffect } from "react";
import { Card, Title, Text, Group, Stack, Badge, Loader, Alert, Table, ThemeIcon, Box } from "@mantine/core";
import { IconTrophy, IconActivity, IconUser, IconMedal } from "@tabler/icons-react";

// ─── FEATURE FLAG ───────────────────────────────────────────────────────────
// Set ke `true` untuk menampilkan kembali widget Top Leaderboard di dashboard
const ENABLE_GAMIFICATION = false;
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_LEADERBOARD_CUTOFF_DATE = "2025-09-20";
const LEADERBOARD_CUTOFF_DATE = process.env.NEXT_PUBLIC_LEADERBOARD_CUTOFF_DATE || DEFAULT_LEADERBOARD_CUTOFF_DATE;

const TopUsersWidget = ({ userClass }) => {
  const [topUsers, setTopUsers] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTopUsers = async () => {
      try {
        setLoading(true);
        const cutoffQuery = encodeURIComponent(LEADERBOARD_CUTOFF_DATE);
        const response = await fetch(`/api/dashboard/top-users?class=${userClass}&limit=10&cutoffDate=${cutoffQuery}`);

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to fetch top users");
        }

        const data = await response.json();
        setTopUsers(data.data || []);
        setMetadata(data.meta || null);
      } catch (err) {
        setError(err.message);
        setMetadata(null);
      } finally {
        setLoading(false);
      }
    };

    if (userClass === "DS") {
      fetchTopUsers();
    }
  }, [userClass]);

  // ENABLE_GAMIFICATION = false → widget tidak dirender sama sekali
  if (!ENABLE_GAMIFICATION) return null;

  // Jangan render jika bukan kelas DS
  if (userClass !== "DS") {
    return null;
  }

  if (loading) {
    return (
      <Card shadow="sm" padding="md" radius="md">
        <Group justify="center" h={200}>
          <Loader size="md" />
        </Group>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert color="red" title="Error" icon={<IconUser size={16} />}>
        {error}
      </Alert>
    );
  }

  const getRankIcon = (rank) => {
    if (rank === 1) return <IconTrophy size={14} color="#FFD43B" />;
    if (rank === 2) return <IconMedal size={14} color="#C0C0C0" />;
    if (rank === 3) return <IconMedal size={14} color="#CD7F32" />;
    return (
      <Text size="xs" fw={600} c="dimmed">
        #{rank}
      </Text>
    );
  };

  const getRankBg = (rank) => {
    if (rank === 1) return "#FFF3CD";
    if (rank === 2) return "#F8F9FA";
    if (rank === 3) return "#FDF2E9";
    return "transparent";
  };

  const rows = topUsers.map((user) => (
    <Table.Tr
      key={user.id}
      style={{
        backgroundColor: getRankBg(user.rank),
        transition: "background-color 150ms ease",
      }}
    >
      <Table.Td width="60px">
        <Group gap="xs" justify="center">
          {user.rank <= 3 ? (
            <ThemeIcon size="sm" variant="transparent" c={user.rank === 1 ? "yellow.7" : user.rank === 2 ? "gray.6" : "orange.6"}>
              {getRankIcon(user.rank)}
            </ThemeIcon>
          ) : (
            getRankIcon(user.rank)
          )}
        </Group>
      </Table.Td>

      <Table.Td>
        <div>
          <Text size="sm" fw={user.rank <= 3 ? 600 : 500} lineClamp={1}>
            {user.name}
          </Text>
          <Stack gap={2}>
            {user.nim && (
              <Text size="xs" c="dimmed" lineClamp={1}>
                {user.nim}
              </Text>
            )}
            <Text size="xs" c="dimmed" lineClamp={1}>
              Run: {user.runCount ?? 0} • Workspace: {user.workspaceCount ?? 0} • AI: {user.aiFeedbackCount ?? 0}
            </Text>
          </Stack>
        </div>
      </Table.Td>

      <Table.Td width="80px">
        <Badge variant="light" color={user.rank === 1 ? "yellow" : user.rank === 2 ? "gray" : user.rank === 3 ? "orange" : "blue"} size="sm" radius="md" style={{ minWidth: "60px" }}>
          {user.totalScore ?? user.activityCount ?? 0}
        </Badge>
      </Table.Td>
    </Table.Tr>
  ));

  return (
    <Card shadow="sm" padding="md" radius="md">
      <Group justify="space-between" mb="md" wrap="nowrap">
        <div>
          <Group gap="xs">
            <IconTrophy size={18} color="#FFD43B" />
            <Title order={5} c="dark.7">
              Top 10 Leaderboard
            </Title>
          </Group>
        </div>
        <Badge variant="dot" color="teal" size="sm">
          DS
        </Badge>
      </Group>

      {topUsers.length === 0 ? (
        <Box ta="center" py="xl">
          <IconActivity size={32} color="var(--mantine-color-gray-4)" />
          <Text c="dimmed" size="sm" mt="xs">
            Belum ada data aktivitas
          </Text>
        </Box>
      ) : (
        <Table verticalSpacing="xs" horizontalSpacing="md" fontSize="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th ta="center" w="60px">
                Rank
              </Table.Th>
              <Table.Th>Student</Table.Th>
              <Table.Th ta="center" w="80px">
                Score
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>{rows}</Table.Tbody>
        </Table>
      )}

      <Text size="xs" c="dimmed" ta="center" mt="sm">
        Skor gabungan = Run + Workspace + Feedback AI
      </Text>
      {metadata?.cutoffDate && (
        <Text size="xs" c="dimmed" ta="center">
          Data diperbarui sampai{" "}
          {new Date(metadata.cutoffDate).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </Text>
      )}
    </Card>
  );
};

export default TopUsersWidget;
