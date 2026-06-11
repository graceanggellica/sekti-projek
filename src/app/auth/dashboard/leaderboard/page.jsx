"use client";

import { useEffect, useState } from "react";
import {
  Container, Title, Text, Card, Group, Avatar, Badge, Box, Center,
  Loader, SegmentedControl, Stack, Paper, ThemeIcon, ActionIcon,
  SimpleGrid, Modal, Divider, Button, ScrollArea, TextInput, Progress,
  Grid,
} from "@mantine/core";
import {
  IconTrophy, IconCrown, IconMedal, IconTrendingUp,
  IconUsers, IconInfoCircle, IconSearch, IconChevronLeft,
  IconCode, IconBrain, IconStar, IconQuestionMark, IconBolt, IconTarget, IconClipboardList
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import RobotLoader from "@/components/RobotLoader";
import { ENABLE_SCORING } from "@/lib/featureFlags";

// ─── FEATURE FLAG ───────────────────────────────────────────────────────────
// Set ke `true` untuk mengaktifkan kembali halaman Leaderboard
const ENABLE_GAMIFICATION = false;
// ─────────────────────────────────────────────────────────────────────────────



/* ── helpers ──────────────────────────────────────────────── */
const XP_PER_LEVEL = 100;

function getLevelProgress(xp) {
  const lvlXp   = (xp || 0) % XP_PER_LEVEL;
  const pct     = Math.round((lvlXp / XP_PER_LEVEL) * 100);
  const toNext  = XP_PER_LEVEL - lvlXp;
  return { pct, toNext, lvlXp };
}

function RankBadge({ rank }) {
  if (rank <= 10) {
    return (
      <Box pos="relative" w={40} h={44} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box style={{ position: 'absolute', top: 16, display: 'flex', justifyContent: 'center', width: '100%', zIndex: 1 }}>
          <Box style={{ position: 'absolute', right: '50%', width: 12, height: 22, backgroundColor: '#DC2626', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)', transform: 'rotate(25deg)', transformOrigin: 'top right', boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.1)' }} />
          <Box style={{ position: 'absolute', left: '50%', width: 12, height: 22, backgroundColor: '#B91C1C', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)', transform: 'rotate(-25deg)', transformOrigin: 'top left', boxShadow: 'inset 0 -2px 4px rgba(0,0,0,0.1)' }} />
        </Box>
        <Center 
          w={30} h={30} 
          style={{ 
            borderRadius: '100%', 
            background: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
            border: '2px solid #B45309',
            zIndex: 2,
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}
        >
          <Box style={{ position: 'absolute', inset: 2, border: '1px dashed rgba(255,255,255,0.6)', borderRadius: '100%' }} />
          <Text fw={900} size="12px" c="white" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)', zIndex: 3 }}>{rank}</Text>
        </Center>
      </Box>
    );
  }
  return (
    <Box w={32} h={32} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Text fw={800} size="sm" c="dark.4">#{rank}</Text>
    </Box>
  );
}

function LevelStar({ level }) {
  const color = level >= 15 ? "#f59e0b" : level >= 10 ? "#2563eb" : "#3b82f6";
  return (
    <Box pos="relative" w={40} h={40}>
      <Center pos="absolute" inset={0}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
            fill={color} stroke={color} strokeWidth="1.5" strokeLinejoin="round"
          />
        </svg>
      </Center>
      <Center pos="absolute" inset={0}>
        <Text fw={900} size="12px" c="white" style={{ lineHeight: 1 }}>{level}</Text>
      </Center>
    </Box>
  );
}

function MedalBanner({ rank, name, type }) {
  const isGold = type === 'gold';
  const colors = {
    gold: { bg: 'linear-gradient(135deg, #FDE047 0%, #F59E0B 100%)', border: '#D97706', ribbon: '#EF4444', ribbonDark: '#991B1B', wing: '#DC2626' },
    silver: { bg: 'linear-gradient(135deg, #F8FAFC 0%, #94A3B8 100%)', border: '#64748B', ribbon: '#EF4444', ribbonDark: '#991B1B', wing: '#DC2626' },
    bronze: { bg: 'linear-gradient(135deg, #FDBA74 0%, #EA580C 100%)', border: '#C2410C', ribbon: '#EF4444', ribbonDark: '#991B1B', wing: '#DC2626' },
  };
  const c = colors[type] || colors.gold;
  const size = isGold ? 85 : 65;
  const fontSize = isGold ? 44 : 32;
  const bannerWidth = isGold ? 150 : 130;

  return (
    <Stack gap={0} align="center" style={{ position: 'relative', zIndex: 10 }}>
      {isGold && (
        <Center pos="absolute" top={-20} left={0} right={0} style={{ zIndex: 4 }}>
          <IconCrown size={28} color="#F59E0B" fill="#FBBF24" style={{ filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.2))" }} />
        </Center>
      )}

      <Center w={size} h={size} style={{ borderRadius: '100%', background: c.bg, border: `4px solid ${c.border}`, boxShadow: '0 4px 8px rgba(0,0,0,0.3)', zIndex: 2, position: 'relative' }}>
        <Box style={{ position: 'absolute', inset: 3, border: '1px dashed rgba(255,255,255,0.6)', borderRadius: '100%' }} />
        <Text fw={900} size={`${fontSize}px`} c="white" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)', zIndex: 3 }}>{rank}</Text>
      </Center>

      <Box style={{ position: 'relative', marginTop: -15, width: bannerWidth, zIndex: 3 }}>
        {/* Left Wing */}
        <Box style={{ position: 'absolute', top: 8, left: -12, width: 28, height: 24, backgroundColor: c.wing, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 10px 50%)', zIndex: 1, filter: 'brightness(0.9)' }} />
        {/* Right Wing */}
        <Box style={{ position: 'absolute', top: 8, right: -12, width: 28, height: 24, backgroundColor: c.wing, clipPath: 'polygon(0 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 0 100%)', zIndex: 1, filter: 'brightness(0.9)' }} />
        
        {/* Shadow Folds */}
        <Box style={{ position: 'absolute', top: 22, left: 10, width: 10, height: 10, backgroundColor: c.ribbonDark, clipPath: 'polygon(100% 0, 100% 100%, 0 0)', zIndex: 1 }} />
        <Box style={{ position: 'absolute', top: 22, right: 10, width: 10, height: 10, backgroundColor: c.ribbonDark, clipPath: 'polygon(0 0, 0 100%, 100% 0)', zIndex: 1 }} />

        {/* Center Ribbon (Decorative) */}
        <Box style={{ 
          position: 'relative', 
          height: 24, 
          background: `linear-gradient(to bottom, ${c.ribbon}, ${c.ribbonDark})`, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          zIndex: 2, 
          boxShadow: '0 4px 6px rgba(0,0,0,0.2)', 
          borderBottom: `2px solid rgba(0,0,0,0.2)`,
          marginLeft: 10, 
          marginRight: 10,
          borderRadius: '2px'
        }}>
          {/* Plain ribbon */}
        </Box>
      </Box>

      {/* Name removed from here - moving to podium block */}
    </Stack>
  );
}

/* ── main component ───────────────────────────────────────── */
export default function LeaderboardPage() {
  const router = useRouter();
  const { user: currentUser } = useUser();
  const [data, setData]               = useState([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [filter, setFilter]           = useState("overall");
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm]   = useState("");
  const [legendOpened, setLegendOpened] = useState(false);

  // ENABLE_GAMIFICATION = false → redirect ke dashboard, halaman tidak dapat diakses
  useEffect(() => {
    if (!ENABLE_GAMIFICATION) {
      router.replace("/auth/dashboard");
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return; // Wait for user data to load

    async function fetchLeaderboard() {
      setIsLoading(true);
      try {
        const classParam = currentUser.role?.toLowerCase() === 'mahasiswa' && currentUser.kelas ? `&className=${encodeURIComponent(currentUser.kelas)}` : '';
        const res    = await fetch(`/api/gamification/leaderboard?filter=${filter}&limit=500${classParam}`);
        const result = await res.json();
        if (result.success) setData(result.data);
      } catch (err) {
        console.error("Error loading leaderboard:", err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchLeaderboard();
  }, [filter, currentUser]);

  /* sudah diurutkan oleh API, tapi sort lagi di sisi klien untuk keamanan */
  const sortedData = [...data].sort((a, b) => {
    if ((a.rank || 0) !== (b.rank || 0)) return (a.rank || 0) - (b.rank || 0);
    return (a.name || "").localeCompare(b.name || "");
  });

  const filteredData = sortedData.filter(
    (u) =>
      (u.name  || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Container size="md" py="md">
      {/* ── Header ── */}
      <Group justify="space-between" mb="md" align="flex-start" wrap="wrap" gap="md">
        <Stack gap={4}>
          <ActionIcon variant="subtle" color="gray" onClick={() => router.push("/auth/dashboard")} mb={4}>
            <IconChevronLeft size={20} />
          </ActionIcon>
          <Group gap="xs">
            <ThemeIcon size="lg" radius="md" variant="gradient" gradient={{ from: "blue", to: "cyan" }}>
              <IconTrophy size={20} />
            </ThemeIcon>
            <Title order={2} fw={900} c="dark.9">Leaderboard Mahasiswa</Title>
          </Group>
          <Text c="dark.3" size="sm" fw={500}>
            Peringkat mahasiswa berdasarkan performa praktik dan quiz.
          </Text>
        </Stack>

        <Group gap="xs">
          {/* Disembunyikan sesuai permintaan: 
          <Button 
            variant="light" 
            color="orange" 
            leftSection={<IconInfoCircle size={16} />}
            radius="xl"
            size="sm"
            onClick={() => setLegendOpened(true)}
          >
            Sistem Penilaian
          </Button>
          */}

          <SegmentedControl
            id="leaderboard-filter-control"
            value={filter}
            onChange={setFilter}
            data={[
              { label: "Semua",   value: "overall"   },
              { label: "Kognitif", value: "kognitif"  },
              { label: "Keaktifan", value: "keaktifan" },
            ]}
            color="blue"
            radius="xl"
            size="sm"
          />
        </Group>
      </Group>



      {/* ── Podium (Top 3) ── */}
      {!isLoading && sortedData.length >= 3 && !searchTerm && (
        <Center mb={25} mt={5}>
          <Group align="flex-end" justify="center" gap="xs" wrap="nowrap" style={{ position: "relative" }}>
            {/* Rank 2 - Silver */}
            <Stack gap={0} align="center" justify="flex-end" style={{ width: 140 }}>
              <MedalBanner rank="2" name={sortedData[1]?.name} type="silver" />
              {ENABLE_SCORING && (
                <Text fw={900} size="10px" c="blue.7" mt={12} mb={4}>{(Number(sortedData[1]?.scoreForRank)||0).toLocaleString()} XP</Text>
              )}
              <Paper w="100%" h={80} style={{ 
                background: "linear-gradient(135deg, #94A3B8 0%, #475569 100%)", 
                borderTop: "3px solid #F1F5F9",
                borderTopLeftRadius: 16, borderTopRightRadius: 16, 
                boxShadow: "0 8px 20px rgba(71, 85, 105, 0.3), inset 0 1px 1px rgba(255,255,255,0.2)",
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 8px',
                marginTop: ENABLE_SCORING ? 0 : 12
              }}>
                <Box style={{ position: 'absolute', top: 0, left: '-50%', width: '200%', height: '100%', background: 'linear-gradient(45deg, transparent 45%, rgba(255,255,255,0.1) 50%, transparent 55%)', transform: 'rotate(-20deg)' }} />
                <Text fw={900} size="12px" c="white" ta="center" style={{ zIndex: 2, textShadow: '0 1px 3px rgba(0,0,0,0.5)', lineHeight: 1.1 }}>
                  {sortedData[1]?.name || "—"}
                </Text>
              </Paper>
            </Stack>

            {/* Rank 1 - Gold */}
            <Stack gap={0} align="center" justify="flex-end" style={{ width: 160, zIndex: 10 }}>
              <MedalBanner rank="1" name={sortedData[0]?.name} type="gold" />
              {ENABLE_SCORING && (
                <Group gap={4} align="center" mt={16} mb={4}>
                  <IconTrophy size={14} color="#F59E0B" fill="#F59E0B" />
                  <Text fw={900} size="12px" c="yellow.8">{(Number(sortedData[0]?.scoreForRank)||0).toLocaleString()} XP</Text>
                </Group>
              )}
              <Paper w="100%" h={115} style={{ 
                background: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)", 
                borderTop: "3px solid #FEF3C7",
                borderTopLeftRadius: 20, borderTopRightRadius: 20, 
                boxShadow: "0 12px 30px rgba(217, 119, 6, 0.4), inset 0 1px 1px rgba(255,255,255,0.3)",
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 10px',
                marginTop: ENABLE_SCORING ? 0 : 16
              }}>
                <Box style={{ position: 'absolute', top: 0, left: '-50%', width: '200%', height: '100%', background: 'linear-gradient(45deg, transparent 45%, rgba(255,255,255,0.2) 50%, transparent 55%)', transform: 'rotate(-20deg)' }} />
                <Text fw={900} size="14px" c="white" ta="center" style={{ zIndex: 2, textShadow: '0 2px 4px rgba(0,0,0,0.5)', lineHeight: 1.1 }}>
                  {sortedData[0]?.name || "—"}
                </Text>
              </Paper>
            </Stack>

            {/* Rank 3 - Bronze */}
            <Stack gap={0} align="center" justify="flex-end" style={{ width: 140 }}>
              <MedalBanner rank="3" name={sortedData[2]?.name} type="bronze" />
              {ENABLE_SCORING && (
                <Text fw={900} size="10px" c="orange.7" mt={12} mb={4}>{(Number(sortedData[2]?.scoreForRank)||0).toLocaleString()} XP</Text>
              )}
              <Paper w="100%" h={55} style={{ 
                background: "linear-gradient(135deg, #EA580C 0%, #9A3412 100%)", 
                borderTop: "3px solid #FFEDD5",
                borderTopLeftRadius: 16, borderTopRightRadius: 16, 
                boxShadow: "0 8px 15px rgba(154, 52, 18, 0.3), inset 0 1px 1px rgba(255,255,255,0.2)",
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 8px',
                marginTop: ENABLE_SCORING ? 0 : 12
              }}>
                <Box style={{ position: 'absolute', top: 0, left: '-50%', width: '200%', height: '100%', background: 'linear-gradient(45deg, transparent 45%, rgba(255,255,255,0.1) 50%, transparent 55%)', transform: 'rotate(-20deg)' }} />
                <Text fw={900} size="11px" c="white" ta="center" style={{ zIndex: 2, textShadow: '0 1px 3px rgba(0,0,0,0.5)', lineHeight: 1.1 }}>
                  {sortedData[2]?.name || "—"}
                </Text>
              </Paper>
            </Stack>
          </Group>
        </Center>
      )}




      {/* ── Table ── */}
      {isLoading ? (
        <RobotLoader />
      ) : (
        <Card withBorder radius={16} p={0} shadow="sm" style={{ overflow: "hidden" }}>
          {/* card header */}
          <Box px="md" py="sm" bg="#f8fafc" style={{ borderBottom: "1px solid #e2e8f0" }}>
            <Group justify="space-between" align="center">
              <Group gap="xs">
                <IconTrophy size={18} color="#2563eb" />
                <Text fw={800} size="sm" c="dark.9">Peringkat Mahasiswa</Text>
                <Badge variant="light" color="blue" radius="md" fw={700}>
                  {data.length} Total
                </Badge>
              </Group>
              <TextInput
                placeholder="Cari mahasiswa..."
                leftSection={<IconSearch size={14} />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.currentTarget.value)}
                radius="xl"
                size="xs"
                w={200}
                styles={{ input: { backgroundColor: "white", border: "1px solid #e2e8f0" } }}
              />
            </Group>
          </Box>

          <Box px="lg" py="xs" style={{ borderBottom: "1px solid #f1f5f9" }}>
            <Grid gutter="md">
              <Grid.Col span={1}>
                <Text size="10px" fw={900} c="dimmed" ta="center" tt="uppercase">Rank</Text>
              </Grid.Col>
              <Grid.Col span={1}>
                <Text size="10px" fw={900} c="dimmed" ta="center" tt="uppercase">Level</Text>
              </Grid.Col>
              <Grid.Col span={ENABLE_SCORING ? 4 : 6}>
                <Text size="10px" fw={900} c="dimmed" tt="uppercase" pl="md">Mahasiswa</Text>
              </Grid.Col>
              {ENABLE_SCORING && (
                <Grid.Col span={3}>
                  <Text size="10px" fw={900} c="dimmed" ta="center" tt="uppercase">Skor</Text>
                </Grid.Col>
              )}
              <Grid.Col span={ENABLE_SCORING ? 3 : 4}>
                <Text size="10px" fw={900} c="dimmed" ta="right" tt="uppercase">Progres Level</Text>
              </Grid.Col>
            </Grid>
          </Box>

          <Stack gap="xs" mt="sm" px="sm" pb="xl">
            {filteredData.length === 0 ? (
              <Center py={60}>
                <Stack align="center" gap="xs">
                  <IconUsers size={54} color="#e2e8f0" />
                  <Text c="dark.4" fw={600}>Tidak ada data mahasiswa</Text>
                </Stack>
              </Center>
            ) : (
              (!searchTerm && sortedData.length >= 3 ? filteredData.slice(3) : filteredData).map((user, idx) => {
                const { pct, toNext } = getLevelProgress(user.xp);
                const isTop3 = (user.rank || 0) <= 3;
                const isCurrentUser = currentUser?.id === user.userId;

                return (
                  <Card
                    key={user.userId || idx}
                    withBorder
                    radius="lg"
                    p="sm"
                    shadow={isCurrentUser ? "md" : "xs"}
                    onClick={() => { if (ENABLE_SCORING) setSelectedUser(user); }}
                    style={{
                      cursor: ENABLE_SCORING ? "pointer" : "default",
                      backgroundColor: isCurrentUser ? "#f0fdf4" : (isTop3 ? "rgba(37,99,235,0.03)" : "white"),
                      border: isCurrentUser ? "2px solid #22c55e" : (isTop3 ? "2px solid rgba(37,99,235,0.15)" : "1px solid #f1f5f9"),
                      transition: "all 0.2s ease",
                    }}
                    className="leaderboard-row-card"
                  >
                    <Grid align="center" gutter="md">
                      {/* Rank */}
                      <Grid.Col span={1}>
                        <Center>
                          <RankBadge rank={user.rank} />
                        </Center>
                      </Grid.Col>

                      {/* Level */}
                      <Grid.Col span={1}>
                        <Center>
                          <LevelStar level={user.level || 1} />
                        </Center>
                      </Grid.Col>

                      {/* Profile & Name */}
                      <Grid.Col span={ENABLE_SCORING ? 4 : 6}>
                        <Group gap="sm" wrap="nowrap" pl="md">
                          <Avatar
                            src={user.avatar || null}
                            size={40}
                            radius="xl"
                            color="blue"
                            style={{ border: isCurrentUser ? "2px solid #22c55e" : "2px solid #f8fafc" }}
                          >
                            {!user.avatar && (user.name || "?").charAt(0).toUpperCase()}
                          </Avatar>
                          <Box style={{ minWidth: 0 }}>
                            <Group gap={6} align="center" wrap="nowrap">
                              <Text fw={800} size="sm" c={isCurrentUser ? "green.9" : "dark.9"} truncate>
                                {(user.name || "—").trim()}
                              </Text>
                              {isCurrentUser && (
                                <Badge color="green" variant="filled" size="xs" radius="sm">
                                  Anda
                                </Badge>
                              )}
                            </Group>
                            <Text size="10px" fw={700} c={isCurrentUser ? "green.7" : "blue.7"} style={{ textTransform: "uppercase", letterSpacing: "0.5px" }}>
                              {user.className || "Mahasiswa"}
                            </Text>
                          </Box>
                        </Group>
                      </Grid.Col>

                      {/* Score */}
                      {ENABLE_SCORING && (
                        <Grid.Col span={3}>
                          <Stack gap={0} align="center">
                            <Text fw={900} size="md" c="blue.9" lh={1}>
                              {(Number(user.scoreForRank) || 0).toLocaleString()}
                            </Text>
                            <Text size="9px" fw={800} c="dimmed" tt="uppercase" ls={0.5}>
                              {filter === "overall" ? "Total XP" : filter.toUpperCase()}
                            </Text>
                          </Stack>
                        </Grid.Col>
                      )}

                      {/* Progress */}
                      <Grid.Col span={ENABLE_SCORING ? 3 : 4}>
                        <Stack gap={4}>
                          <Group justify="space-between" mb={-4}>
                            <Text size="9px" fw={800} c="dimmed">PROGRESS</Text>
                            <Text size="9px" fw={900} c="blue.7">{pct}%</Text>
                          </Group>
                          <Progress value={pct} size={6} radius="xl" color="blue" bg="#f1f5f9" />
                          <Text size="9px" fw={700} ta="right" c="dark.3">
                            {toNext} XP ke Lv {(user.level || 1) + 1}
                          </Text>
                        </Stack>
                      </Grid.Col>
                    </Grid>
                  </Card>
                );
              })
            )}
          </Stack>
        </Card>
      )}

      {/* ── Detail Modal ── */}
      <Modal
        opened={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        withCloseButton={false}
        title={
          <Group gap="xs">
            <ThemeIcon size="sm" radius="md" color="blue" variant="light">
              <IconTrendingUp size={14} />
            </ThemeIcon>
            <Text fw={900} size="md" c="dark.9">Detail Performa Mahasiswa</Text>
          </Group>
        }
        radius={24}
        size="lg"
        centered
        styles={{
          header: { borderBottom: "1px solid #e9ecef", paddingBottom: 12 },
          body:   { paddingTop: 16 },
        }}
      >
        {selectedUser && (() => {
          const { pct, toNext } = getLevelProgress(selectedUser.xp);
          const kognitif  = selectedUser.breakdown?.kognitif  || {};
          const keaktifan = selectedUser.breakdown?.keaktifan || {};

          return (
            <Stack gap="lg">
              {/* Profile header */}
              <Paper p="md" radius="xl" bg="linear-gradient(135deg,#1d4ed8,#2563eb)" style={{ color: "white" }}>
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Group gap="md" wrap="nowrap">
                    <Avatar
                      src={selectedUser.avatar || null}
                      size={52}
                      radius="xl"
                      style={{ border: "2px solid rgba(255,255,255,0.5)" }}
                    >
                      {!selectedUser.avatar && (selectedUser.name || "?").charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                      <Text fw={900} size="lg" c="white" lh={1.2}>
                        {selectedUser.name || "—"}
                      </Text>
                      <Text size="xs" fw={600} c="rgba(255,255,255,0.8)" mt={2}>
                        {selectedUser.className || "Mahasiswa"} · Rank #{selectedUser.rank}
                      </Text>
                      <Group gap={6} mt={6}>
                        <LevelStar level={selectedUser.level || 1} />
                        <Text size="xs" fw={700} c="white">Level {selectedUser.level || 1}</Text>
                      </Group>
                    </Box>
                  </Group>
                  <Stack align="flex-end" gap={0}>
                    <Text fw={900} size="28px" c="white" lh={1}>{(selectedUser.xp || 0).toLocaleString()}</Text>
                    <Text size="10px" fw={700} c="rgba(255,255,255,0.75)">TOTAL XP</Text>
                  </Stack>
                </Group>

                {/* XP progress */}
                <Box mt="md">
                  <Group justify="space-between" mb={4}>
                    <Text size="xs" fw={700} c="rgba(255,255,255,0.85)">Progress ke Level {(selectedUser.level || 1) + 1}</Text>
                    <Text size="xs" fw={700} c="rgba(255,255,255,0.85)">{pct}%</Text>
                  </Group>
                  <Progress value={pct} size="md" radius="xl" color="white" bg="rgba(255,255,255,0.25)" />
                  <Text size="10px" fw={600} c="rgba(255,255,255,0.7)" mt={4}>{toNext} XP lagi</Text>
                </Box>
              </Paper>

              {/* Score breakdown */}
              <SimpleGrid cols={2} spacing="md">
                {/* Kognitif */}
                <Paper withBorder p="md" radius="lg" bg="#fffbeb" style={{ borderLeft: "4px solid #f59e0b" }}>
                  <Group gap="xs" mb="sm">
                    <ThemeIcon size="sm" radius="md" color="orange" variant="light">
                      <IconCode size={12} />
                    </ThemeIcon>
                    <Text fw={900} size="sm" c="orange.9">Kognitif (80%)</Text>
                    <Badge color="orange" variant="filled" ml="auto">{kognitif.score || 0} Pts</Badge>
                  </Group>
                  <Stack gap={6}>
                    <Group justify="space-between">
                      <Text size="xs" fw={600} c="dark.6">Nilai Coding (Avg)</Text>
                      <Text size="xs" fw={800} c="dark.9">{kognitif.coding || 0}</Text>
                    </Group>
                    <Group justify="space-between">
                      <Text size="xs" fw={600} c="dark.6">Nilai Quiz (Avg)</Text>
                      <Text size="xs" fw={800} c="dark.9">{kognitif.quiz || 0}</Text>
                    </Group>
                    <Group justify="space-between">
                      <Text size="xs" fw={600} c="dark.6">Retry Bonus</Text>
                      <Text size="xs" fw={800} c="dark.9">{kognitif.retry || 0}</Text>
                    </Group>
                    <Divider variant="dashed" />
                    <Text size="9px" fw={700} c="orange.7" ta="center">Formula: (Coding + Quiz + Retry) / 3</Text>
                  </Stack>
                </Paper>

                {/* Keaktifan */}
                <Paper withBorder p="md" radius="lg" bg="#ecfdf5" style={{ borderLeft: "4px solid #10b981" }}>
                  <Group gap="xs" mb="sm">
                    <ThemeIcon size="sm" radius="md" color="teal" variant="light">
                      <IconBrain size={12} />
                    </ThemeIcon>
                    <Text fw={900} size="sm" c="teal.9">Keaktifan (20%)</Text>
                    <Badge color="teal" variant="filled" ml="auto">{keaktifan.score || 0} Pts</Badge>
                  </Group>
                  <Stack gap={6}>
                    {[
                      ["Materi Selesai", keaktifan.materiSelesai ?? "—"],
                      ["Consistency",   keaktifan.consistency  || 0],
                      ["Speed Coding",  keaktifan.speedCoding  || 0],
                      ["Speed Quiz",    keaktifan.speedQuiz    || 0],
                      ["Participation", keaktifan.participation|| 0],
                    ].map(([label, val]) => (
                      <Group key={label} justify="space-between">
                        <Text size="xs" fw={600} c="dark.6">{label}</Text>
                        <Text size="xs" fw={800} c="dark.9">{val}</Text>
                      </Group>
                    ))}
                    <Divider variant="dashed" />
                    <Text size="9px" fw={700} c="teal.7" ta="center">Formula: (Prak. + Quiz) / 2</Text>
                  </Stack>
                </Paper>
              </SimpleGrid>

              {/* Formula note */}
              <Paper withBorder p="md" radius="lg" bg="#fffbeb" style={{ borderLeft: "4px solid #fbbf24" }}>
                <Group gap="xs" mb={6}>
                  <IconInfoCircle size={16} color="#d97706" />
                  <Text fw={800} size="sm" c="yellow.9">Cara Hitung XP</Text>
                </Group>
                <Text size="xs" fw={600} c="dark.6" mb="xs">
                  XP akhir menggabungkan kemampuan praktik dan keaktifan belajar.
                </Text>
                <Paper bg="white" p="xs" radius="md">
                  <Text fw={800} size="xs" ta="center" c="dark.8" ff="monospace">
                    XP = (Kognitif × 0.8) + (Keaktifan × 0.2)
                  </Text>
                </Paper>
              </Paper>

              <Button variant="filled" color="blue" radius="xl" onClick={() => setSelectedUser(null)}>
                Tutup Detail
              </Button>
            </Stack>
          );
        })()}
      </Modal>

      {/* ── Legend Modal (Sistem Penilaian) ── */}
      <Modal
        opened={legendOpened}
        onClose={() => setLegendOpened(false)}
        title={
          <Group gap="xs">
            <ThemeIcon size="sm" radius="md" color="orange" variant="light">
              <IconQuestionMark size={14} />
            </ThemeIcon>
            <Text fw={900} size="md">Penjelasan Sistem Penilaian (XP)</Text>
          </Group>
        }
        radius={24}
        size="lg"
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">Sistem penilaian SEKTi didasarkan pada dua kategori utama untuk memastikan keseimbangan antara kemampuan kognitif dan keaktifan mahasiswa.</Text>
          
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            {/* Kognitif Card */}
            <Paper p="md" radius="lg" withBorder style={{ borderLeft: "6px solid #f59e0b", backgroundColor: "#fffbeb" }}>
              <Group gap="xs" mb="xs">
                <ThemeIcon color="orange" variant="light" size="sm"><IconBrain size={14} /></ThemeIcon>
                <Text fw={900} size="sm" c="orange.9">KOGNITIF (80%)</Text>
              </Group>
              <Stack gap={8}>
                <Box>
                  <Text fw={800} size="xs">Coding Score</Text>
                  <Text size="11px" c="dark.6">Nilai hasil pengerjaan coding berdasarkan kebenaran dan kelengkapan.</Text>
                </Box>
                <Box>
                  <Text fw={800} size="xs">Quiz Score</Text>
                  <Text size="11px" c="dark.6">Nilai hasil pengerjaan quiz sesuai materi.</Text>
                </Box>
                <Box>
                  <Text fw={800} size="xs">Retry Effort</Text>
                  <Text size="11px" c="dark.6">Usaha mencoba ulang untuk memperbaiki hasil (Bonus Percobaan).</Text>
                </Box>
              </Stack>
            </Paper>

            {/* Keaktifan Card */}
            <Paper p="md" radius="lg" withBorder style={{ borderLeft: "6px solid #10b981", backgroundColor: "#ecfdf5" }}>
              <Group gap="xs" mb="xs">
                <ThemeIcon color="teal" variant="light" size="sm"><IconBolt size={14} /></ThemeIcon>
                <Text fw={900} size="sm" c="teal.9">KEAKTIFAN (20%)</Text>
              </Group>
              <Stack gap={8}>
                <Box>
                  <Text fw={800} size="xs">Consistency</Text>
                  <Text size="11px" c="dark.6">Konsistensi mengerjakan coding tanpa sering terlewat.</Text>
                </Box>
                <Box>
                  <Text fw={800} size="xs">Speed Bonus</Text>
                  <Text size="11px" c="dark.6">Bonus kecepatan (Early/Mepet deadline).</Text>
                </Box>
                <Box>
                  <Text fw={800} size="xs">Participation</Text>
                  <Text size="11px" c="dark.6">Keikutsertaan dalam kuis mingguan.</Text>
                </Box>
              </Stack>
            </Paper>
          </SimpleGrid>

          <Paper p="md" radius="lg" bg="blue.0" withBorder style={{ borderStyle: "dashed", borderColor: "var(--mantine-color-blue-4)" }}>
            <Group justify="space-between" mb={8}>
              <Text fw={900} size="sm" c="blue.9">RUMUS AKHIR XP</Text>
              <Badge color="blue" variant="filled" size="sm">Standard SEKTi</Badge>
            </Group>
            <Center p="sm" bg="white" style={{ borderRadius: 12, border: "1px solid var(--mantine-color-blue-2)" }}>
              <Text fw={900} size="md" c="blue.8" ff="monospace">
                XP = (Kognitif × 0.8) + (Keaktifan × 0.2)
              </Text>
            </Center>
            <Text size="10px" c="dimmed" mt={8} ta="center">
              *XP ini digunakan untuk menentukan Peringkat (Rank) dan Level Anda.
            </Text>
          </Paper>

          <Group justify="center" mt="sm">
            <Button variant="light" color="blue" radius="xl" fullWidth onClick={() => setLegendOpened(false)}>
              Mengerti
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}

/* ── style constants ───────────────────────────────────────── */
const thStyle = {
  textAlign: "left",
  padding: "12px 16px",
  color: "#475569", // dark.6 for better contrast
  fontSize: "12px",
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  whiteSpace: "nowrap",
  backgroundColor: "#f8fafc",
};

const tdStyle = {
  padding: "16px",
  verticalAlign: "middle",
};
