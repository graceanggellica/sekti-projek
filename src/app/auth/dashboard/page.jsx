"use client";
import {
  Grid, Card, Text, Title, Group, Progress, Button, Container,
  ThemeIcon, Badge, Stack, Box, Center, Paper, SimpleGrid,
  Modal, Divider, ActionIcon, Tooltip as MantineTooltip,
  Popover, Checkbox, RingProgress, TextInput
} from "@mantine/core";
import { useRouter } from "next/navigation";
import {
  IconCode, IconBook2, IconQuestionMark, IconCheck, IconTargetArrow,
  IconInfoCircle, IconChevronRight, IconChevronLeft, IconTrendingUp, IconCalendar,
  IconFlame, IconClipboardList, IconStar, IconAward, IconBolt,
  IconDownload, IconFilter, IconTrophy, IconArrowUpRight, IconCopy
} from "@tabler/icons-react";
import { useUser } from "@/hooks/useUser";
import { useState, useMemo, useEffect, Fragment } from "react";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import dayjs from "dayjs";
import { notifications } from "@mantine/notifications";
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, CartesianGrid, XAxis, YAxis, Tooltip as RechartsTooltip, Bar } from "recharts";
import RouteSkeleton from "@/components/loading/RouteSkeleton";
import { ENABLE_SCORING } from "@/lib/featureFlags";
import Lottie from "lottie-react";
import successAnimation from "@/assets/lottie/success.json";
// ─── FEATURE FLAGS ───────────────────────────────────────────────────────────
// Set ke `true` untuk menampilkan kembali fitur gamifikasi di dashboard
const ENABLE_GAMIFICATION = false;
// Set ke `true` untuk menampilkan kembali hasil auto scoring di task coding
const ENABLE_AUTOSCORING = false;
// ─────────────────────────────────────────────────────────────────────────────

export default function MahasiswaDashboard() {
  const router = useRouter();
  const { user } = useUser();
  const [detailModal, setDetailModal] = useState(null);
  const [kalenderModal, setKalenderModal] = useState(null);
  const [showStatsDetail, setShowStatsDetail] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [expandedCats, setExpandedCats] = useState({}); // { 'uncompleted-quiz': true, ... }
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskDetailModal, setTaskDetailModal] = useState(false);
  // New calendar event detail state
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventDetailModal, setEventDetailModal] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const toggleExpand = (id) => setExpandedCats(prev => ({ ...prev, [id]: !prev[id] }));

  const goWorkspace = () => router.push("/auth/dashboard/workspace");
  const goCourse = () => router.push("/auth/dashboard/course");

  const handleTaskAction = (task) => {
    // Track navigation / start interaction before navigating
    try {
      if (task.type === 'read' && task.slug) {
        trackInteraction(`dashboard:open-material:${task.slug}`, `Open material ${task.title}`);
      }
      if (task.type === 'quiz' && task.quizId) {
        trackInteraction(`dashboard:open-quiz:${task.quizId}`, `Open quiz ${task.title}`);
        // best-effort: emit an initialized/attempt signal for telemetry (attempt id is a nav marker)
        trackQuizAttempt(String(task.quizId), task.title, `nav-${Date.now()}`);
      }
      if (task.type === 'code' && task.weekId) {
        trackInteraction(`dashboard:open-code:${task.weekId}`, `Open coding ${task.title}`);
      }
    } catch (e) {
      console.warn('Tracking error', e);
    }

    if (task.type === "quiz" && task.quizId) {
      router.push(`/auth/dashboard/quiz/${task.quizId}`);
    } else if (task.type === "code" && task.weekId) {
      router.push(`/auth/dashboard/course/week/${task.weekId}/task`);
    } else if (task.type === "read" && task.slug) {
      router.push(`/auth/dashboard/course/${task.slug}`);
    } else {
      goCourse();
    }
  };

  const handleTaskClick = (task) => {
    // Always open the task detail modal for any task.
    setSelectedTask(task);
    setTaskDetailModal(true);
  };

  // Calendar event click handler
  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setEventDetailModal(true);
  };

  // Mock Data / Context
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [displayedMonth, setDisplayedMonth] = useState(new Date());
  const { trackInteraction, trackMaterialInitialized, trackQuizAttempt, trackTaskSubmissionInitiated } = useXapiTracking();

  // monthSummary removed: mini popover card disabled per UX request

  // Fetch Stats
  useEffect(() => {
    const cached = localStorage.getItem("dashboard:stats");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setStats(parsed);
        setIsLoading(false);
      } catch (e) {
        console.warn("Failed to parse cached stats:", e);
      }
    }

    fetch('/api/mahasiswa/dashboard-stats')
      .then(res => {
        if (!res.ok) return res.json().then(err => { throw new Error(err.error || 'Server error'); });
        return res.json();
      })
      .then(data => {
        setStats(data);
        localStorage.setItem("dashboard:stats", JSON.stringify(data));
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Dashboard Stats Fetch Error:", err);
        if (!cached) {
          setStats({ error: err.message });
        }
        setIsLoading(false);
      });
  }, []);

  // Dynamic Date Info
  const now = new Date();
  const currentMonthName = displayedMonth.toLocaleString('default', { month: 'long' });
  const currentYear = displayedMonth.getFullYear();
  const todayDate = now.getDate();

  // Calculate current week range (Sun to Sat)
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  const endOfWeek = new Date(now);
  endOfWeek.setDate(now.getDate() + (6 - dayOfWeek));

  const activeWeekNum = 3; // Keep as reference to the learning week

  // Real Data — prefer stats API (computes from real quiz/material results), fallback to user hook
  const apiGamif = stats?.gamificationStats;
  const hookGamif = user?.gamification;
  const gamification = (apiGamif && apiGamif.xp > 0)
    ? apiGamif
    : (hookGamif && hookGamif.xp > 0)
      ? hookGamif
      : apiGamif || { xp: 0, level: 1, kognitif_score: 0, keaktifan_score: 0 };

  const icsUrl = useMemo(() => {
    if (typeof window === "undefined" || !stats?.calendarToken) return "";
    return `${window.location.origin}/api/calendar/export?token=${stats.calendarToken}`;
  }, [stats?.calendarToken]);

  const handleCopyUrl = () => {
    if (!icsUrl) return;
    navigator.clipboard.writeText(icsUrl)
      .then(() => {
        notifications.show({
          title: "Sukses",
          message: "URL ICS berhasil disalin.",
          color: "green",
          icon: <IconCheck size={16} />
        });
      })
      .catch((err) => {
        console.error("Gagal menyalin URL:", err);
        notifications.show({
          title: "Gagal",
          message: "Gagal menyalin URL",
          color: "red"
        });
      });
  };

  const handleDownloadIcs = () => {
    if (!icsUrl) return;
    window.location.href = icsUrl;
  };

  const userStats = {
    xp: gamification.xp || 0,
    level: gamification.level || 1,
    progress: gamification.xp > 0 ? ((gamification.xp % 50) / 50 * 100) : 0,
    performance: user?.performance || "MEDIUM",
    cognitive: Math.round(gamification.kognitif_score || 0),
    active: Math.round(gamification.keaktifan_score || 0),
    rank: gamification.rank || 0
  };

  const statusMateriData = stats?.statusMateri || [
    { name: "Selesai", value: 0, color: "#12b886" },
    { name: "Berlangsung", value: 0, color: "#3b82f6" },
    { name: "Belum Mulai", value: 0, color: "#e2e8f0" },
  ];

  const nilaiData = stats?.nilaiData || Array.from({ length: 7 }, (_, i) => ({ name: `W${i + 1}`, kuis: 0, tugas: 0 }));

  const calendarEvents = stats?.calendarEvents || {};

  const calendarDays = useMemo(() => {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      const isToday = d === todayDate && dateObj.getMonth() === now.getMonth() && dateObj.getFullYear() === now.getFullYear();
      const isCurrentWeek = dateObj >= startOfWeek && dateObj <= endOfWeek;
      const iso = dayjs(dateObj).format('YYYY-MM-DD');
      // Deduplicate events client-side by type+label+deadline/event timestamp to avoid duplicates
      const rawDayEvents = (stats?.calendarEvents && stats.calendarEvents[iso]) || [];
      const dayEvents = (() => {
        const map = new Map();
        for (const ev of rawDayEvents) {
          const key = `${ev.type}:${ev.label}:${ev.deadlineISO || ev.eventISO || ''}`;
          if (!map.has(key)) map.set(key, ev);
        }
        return Array.from(map.values());
      })();
      days.push({
        id: `${year}-${month + 1}-${d}`,
        date: d,
        isToday,
        isCurrentWeek,
        events: dayEvents,
      });
    }
    return days;
  }, [displayedMonth, now, todayDate, startOfWeek, endOfWeek, stats]);

  // Real task data from API
  const rawCompleted = stats?.completedTasks || [];
  const rawUncompleted = stats?.uncompletedTasks || [];

  const getIcon = (type) => {
    if (type === "quiz") return <IconQuestionMark size={14} />;
    if (type === "code") return <IconCode size={14} />;
    return <IconBook2 size={14} />;
  };
  const getColor = (type) => {
    if (type === "quiz") return "blue";
    if (type === "code") return "teal";
    return "orange";
  };

  const uncompletedTasks = rawUncompleted.map(t => ({ ...t, icon: getIcon(t.type), color: getColor(t.type) }));
  const completedTasks = rawCompleted.map(t => ({ ...t, icon: getIcon(t.type) }));

  // Sorting: Active week items first
  const sortedUncompleted = useMemo(() => {
    return [...uncompletedTasks].sort((a, b) => {
      if (a.week === activeWeekNum && b.week !== activeWeekNum) return -1;
      if (a.week !== activeWeekNum && b.week === activeWeekNum) return 1;
      return 0;
    });
  }, [uncompletedTasks, activeWeekNum]);

  const [calendarFilter, setCalendarFilter] = useState({ tugas: true, kuis: true });

  const handleExportCalendar = () => {
    setExportModalOpen(true);
  };

  const currentFocus = useMemo(() => {
    if (!sortedUncompleted || sortedUncompleted.length === 0) return null;
    return sortedUncompleted.find(t => t.week === activeWeekNum) || sortedUncompleted[0];
  }, [sortedUncompleted, activeWeekNum]);

  // Vibrant green/teal gradient that perfectly matches SEKTI's primary brand color
  const activeGradient = "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)";
  // Blue gradient for the Focus card to create contrast
  const focusGradient = "linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)";

  if (isLoading && !stats) {
    return <RouteSkeleton />;
  }

  if (stats && stats.error) {
    return (
      <Container size="xl" py="md">
        <Paper p="xl" radius="xl" withBorder style={{ borderColor: '#fee2e2', backgroundColor: '#fef2f2' }}>
          <Text fw={700} c="red.8">Gagal Memuat Dashboard</Text>
          <Text size="sm" c="red.6" mt="xs">{stats.error}</Text>
        </Paper>
      </Container>
    );
  }

  return (
    <Container size="xl" py="md" style={{ overflowX: "hidden" }}>

      {/* ─── TOP SECTION: CHARTS & CALENDAR (CARDLESS) ─── */}
      <Grid gutter={12} mb={20}>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Box
            p="md"
            h={250}
            style={{
              borderRadius: "20px",
              backgroundColor: "white",
              border: "1px solid #e2e8f0",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.04)";
              e.currentTarget.style.borderColor = "#10b981";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.03)";
              e.currentTarget.style.borderColor = "#e2e8f0";
            }}
          >
            <Group justify="space-between" align="center" mb={10} wrap="nowrap" h={32}>
              <Group gap="xs" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                <ThemeIcon color="teal.7" variant="light" size="sm" radius="md"><IconClipboardList size={14} /></ThemeIcon>
                <Text fw={800} size="xs" lh={1.2} truncate="end" c="gray.9">Distribusi Status Materi</Text>
              </Group>
            </Group>

            <Group gap={0} align="center" wrap="nowrap" h={140} justify="center" mt={25}>
              <Box w={110} h={110} pos="relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusMateriData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={50}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusMateriData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <Center pos="absolute" inset={0} style={{ pointerEvents: 'none' }}>
                  <Stack gap={0} align="center" style={{ marginTop: "-5px" }}>
                    <Text size="24px" fw={800} lh={1} c="dark.9">{stats?.totalContent || 7}</Text>
                    <Text size="8px" fw={800} c="dimmed" tt="uppercase">Materi</Text>
                  </Stack>
                </Center>
              </Box>

              <Stack gap={2} ml="md" style={{ flexShrink: 0 }}>
                {statusMateriData.map((item, i) => (
                  <Group key={i} gap={6} wrap="nowrap" h={24}>
                    <Box w={8} h={8} bg={item.color} style={{ borderRadius: "50%" }} />
                    <Text size={10} fw={800} c="dimmed">
                      {item.name} <Text span fw={800} c="dark.4">({item.value})</Text>
                    </Text>
                  </Group>
                ))}
              </Stack>
            </Group>
          </Box>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 4 }}>
          <Box
            p="md"
            h={250}
            style={{
              borderRadius: "20px",
              backgroundColor: "white",
              border: "1px solid #e2e8f0",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.04)";
              e.currentTarget.style.borderColor = "#3b82f6";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.03)";
              e.currentTarget.style.borderColor = "#e2e8f0";
            }}
          >
            <Group justify="space-between" align="center" mb={10} wrap="nowrap" h={32}>
              <Group gap="xs" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                <ThemeIcon color="blue.7" variant="light" size="sm" radius="md"><IconTrendingUp size={14} /></ThemeIcon>
                <Text fw={800} size="xs" lh={1.2} truncate="end" c="gray.9">Distribusi Nilai Tugas & Quiz</Text>
              </Group>
              <Group gap="sm" wrap="nowrap" style={{ flexShrink: 0 }}>
                <Group gap={4} wrap="nowrap">
                  <Box w={6} h={6} bg="#3b82f6" style={{ borderRadius: "2" }} />
                  <Text size={9} fw={800} c="dimmed">Quiz</Text>
                </Group>
                <Group gap={4} wrap="nowrap">
                  <Box w={6} h={6} bg="#12b886" style={{ borderRadius: "2" }} />
                  <Text size={9} fw={800} c="dimmed">Tugas</Text>
                </Group>
              </Group>
            </Group>

            <Box h={140} mt={25}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nilaiData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 800 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 9, fill: "#94a3b8", fontWeight: 800 }}
                    domain={[0, 100]}
                    ticks={[0, 50, 100]}
                  />
                  <RechartsTooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: 16, border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", padding: "10px" }}
                  />
                  <Bar dataKey="kuis" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={14} />
                  <Bar dataKey="tugas" fill="#12b886" radius={[6, 6, 0, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Box>
        </Grid.Col>

        {/* Mini Calendar */}
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Box
            p="md"
            h={250}
            style={{
              borderRadius: "20px",
              backgroundColor: "white",
              border: "1px solid #e2e8f0",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-4px)";
              e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.04)";
              e.currentTarget.style.borderColor = "#6366f1";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "none";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.03)";
              e.currentTarget.style.borderColor = "#e2e8f0";
            }}
          >
            <Group justify="space-between" align="center" mb={0} wrap="nowrap" h={32}>
              <Group gap="xs" wrap="nowrap" style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
                <Group wrap="nowrap" align="center" style={{ cursor: 'default' }}>
                  <ThemeIcon color="indigo.6" variant="light" size="sm" radius="md"><IconCalendar size={14} /></ThemeIcon>
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    onClick={() => setDisplayedMonth(d => dayjs(d).subtract(1, 'month').toDate())}
                    aria-label="previous month"
                    style={{ marginLeft: 4, color: '#64748b' }}
                  >
                    <IconChevronLeft size={16} />
                  </ActionIcon>
                  <Text suppressHydrationWarning fw={800} size="xs" lh={1.2} truncate="end" c="gray.9" style={{ margin: '0 4px' }}>{dayjs(displayedMonth).format('MMMM')} {displayedMonth.getFullYear()}</Text>
                  <ActionIcon 
                    size="sm" 
                    variant="subtle" 
                    onClick={() => setDisplayedMonth(d => dayjs(d).add(1, 'month').toDate())} 
                    style={{ color: '#64748b' }}
                    aria-label="next month"
                  >
                    <IconChevronRight size={16} />
                  </ActionIcon>
                </Group>
              </Group>
              <Group gap={2}>
                <MantineTooltip label="Export Kalender" position="bottom" withArrow>
                  <ActionIcon
                    size="sm"
                    variant="subtle"
                    color="gray"
                    onClick={handleExportCalendar}
                  >
                    <IconDownload size={14} />
                  </ActionIcon>
                </MantineTooltip>
                <Popover width={180} position="bottom-end" withArrow shadow="xl" radius="lg">
                  <Popover.Target>
                    <MantineTooltip label="Filter" position="bottom" withArrow>
                      <ActionIcon size="sm" variant="subtle" color="gray"><IconFilter size={14} /></ActionIcon>
                    </MantineTooltip>
                  </Popover.Target>
                  <Popover.Dropdown p="sm">
                    <Text size="xs" fw={900} mb="xs" c="dark.9" tt="uppercase">Filter Kalender</Text>
                    <Stack gap={6}>
                      <Checkbox
                        size="xs"
                        label={<Group gap={6}><Box w={6} h={6} bg="green.6" style={{ borderRadius: "50%" }} /><Text size="xs" fw={700} c="dark.9">Tugas</Text></Group>}
                        color="green"
                        checked={calendarFilter.tugas}
                        onChange={(e) => setCalendarFilter({ ...calendarFilter, tugas: e.currentTarget.checked })}
                      />
                      <Checkbox
                        size="xs"
                        label={<Group gap={6}><Box w={6} h={6} bg="blue.6" style={{ borderRadius: "50%" }} /><Text size="xs" fw={700} c="dark.9">Quiz</Text></Group>}
                        color="blue"
                        checked={calendarFilter.kuis}
                        onChange={(e) => setCalendarFilter({ ...calendarFilter, kuis: e.currentTarget.checked })}
                      />
                    </Stack>
                  </Popover.Dropdown>
                </Popover>
              </Group>
            </Group>
            <SimpleGrid cols={7} spacing="2px" verticalSpacing="2px" mt="-20px">
              {["M", "S", "S", "R", "K", "J", "S"].map((d, i) => (
                <Text key={i} ta="center" size={10} fw={900} c="gray.8" mb={0}>{d}</Text>
              ))}
              {calendarDays.map(({ id, date, isToday, isCurrentWeek, events }) => (
                <Center
                  key={id}
                  h="20px"
                  style={{
                    borderRadius: 8,
                    backgroundColor: isToday ? "#3b82f6" : isCurrentWeek ? "#f8fafc" : "transparent",
                    color: isToday ? "white" : "#334155",
                    fontWeight: isToday || events.length > 0 ? 900 : 700,
                    fontSize: 10,
                    cursor: events.length > 0 ? "pointer" : "default",
                    transition: "all 0.2s",
                    position: "relative"
                  }}
                  onClick={() => {
                                // ensure events passed to modal are deduplicated client-side
                                const deduped = (() => {
                                  const m = new Map();
                                  for (const ev of events) {
                                    const k = `${ev.type}:${ev.label}:${ev.deadlineISO || ev.eventISO || ''}`;
                                    if (!m.has(k)) m.set(k, ev);
                                  }
                                  return Array.from(m.values());
                                })();

                                if (deduped.length === 1 && (deduped[0].type === 'quiz' || deduped[0].type === 'code')) {
                                  handleEventClick(deduped[0]);
                                } else if (deduped.length > 0) {
                                  setKalenderModal({ date, events: deduped });
                                }
                  }}
                >
                  {date}
                  {events.length > 0 && (
                    <Group gap={2} pos="absolute" bottom={2} justify="center">
                      {events.slice(0, 3).map((e, idx) => {
                        const dotColor = e.isOpening ? "#eab308" : e.isDeadline ? "#ef4444" : (e.type === "quiz" ? "#3b82f6" : "#10b981");
                        return (
                          <Box
                            key={idx}
                            w={3}
                            h={3}
                            style={{
                              borderRadius: "50%",
                              backgroundColor: dotColor,
                            }}
                          />
                        );
                      })}
                    </Group>
                  )}
                </Center>
              ))}
            </SimpleGrid>
          </Box>
        </Grid.Col>
      </Grid>


      {/* ─── SECTION UTAMA: GAMIFIKASI (XP / RANK / LEVEL) ─── */}
      {/* ENABLE_GAMIFICATION = false → section ini disembunyikan dari UI */}
      {ENABLE_GAMIFICATION && (
      <Box
        mb={20}
        style={{
          position: "relative",
          borderRadius: "20px",
          padding: "2px",
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(37, 99, 235, 0.15) 100%)",
        }}
      >
        <Box
          py={15}
          px={25}
          style={{
            borderRadius: "18px",
            background: "rgba(255, 255, 255, 0.85)",
            backdropFilter: "blur(20px)",
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(255, 255, 255, 0.5)",
            boxShadow: "0 8px 25px rgba(0,0,0,0.02)"
          }}
        >
          {/* Decorative Floating Shapes */}
          <Box style={{ position: "absolute", top: -10, left: -10, width: 60, height: 60, borderRadius: "50%", background: "radial-gradient(circle, rgba(16, 185, 129, 0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
          <Box style={{ position: "absolute", bottom: -15, right: 60, width: 120, height: 120, borderRadius: "50%", background: "radial-gradient(circle, rgba(37, 99, 235, 0.04) 0%, transparent 70%)", pointerEvents: "none" }} />

          <Grid align="center" gutter={25}>

            {/* 1. PRIMARY METRICS (XP, RANK & PROGRESS) */}
            <Grid.Col span={{ base: 12, md: 8 }}>
              <Group wrap="nowrap" align="center" gap="xl" justify="space-between" style={{ height: "100%" }}>

                {/* XP Block */}
                <Group wrap="nowrap" gap="md">
                  <Box style={{ position: 'relative', width: 56, height: 56 }}>
                    <Box style={{ position: 'absolute', inset: 0, background: 'rgba(16, 185, 129, 0.15)', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
                    <Box style={{ position: 'absolute', inset: '6px', background: '#10b981', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconBolt size={24} color="white" fill="white" />
                    </Box>
                  </Box>
                  <Stack gap={2} justify="center">
                    <Text size="10px" fw={700} c="dark.7" tt="uppercase" ls={0.5}>XP Points</Text>
                    <Text fw={700} size="28px" c="dark.7" lh={1}>{userStats.xp}</Text>
                  </Stack>
                </Group>

                <Divider orientation="vertical" color="gray.2" style={{ height: "60px", opacity: 0.5 }} />

                {/* Rank Block */}
                <Group wrap="nowrap" gap="md">
                  <Box style={{ position: 'relative', width: 56, height: 56 }}>
                    <Box style={{ position: 'absolute', inset: 0, background: 'rgba(59, 130, 246, 0.15)', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }} />
                    <Box style={{ position: 'absolute', inset: '6px', background: '#3b82f6', clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconTrophy size={22} color="white" fill="white" />
                    </Box>
                  </Box>
                  <Stack gap={2} justify="center">
                    <Text size="10px" fw={700} c="dark.7" tt="uppercase" ls={0.5}>Rank</Text>
                    <Text fw={700} size="28px" c="dark.7" lh={1}>#{userStats.rank}</Text>
                  </Stack>
                </Group>

                <Divider orientation="vertical" color="gray.2" style={{ height: "60px", opacity: 0.5 }} />

                {/* Progress Block */}
                <Stack gap={6} justify="center" style={{ flex: 1, minWidth: 200 }}>
                  <Stack gap={0}>
                    <Text size="10px" fw={700} c="dark.7" tt="uppercase" ls={0.5}>Progress</Text>
                    <Text fw={700} size="16px" c="dark.7" lh={1.2}>Level {userStats.level}</Text>
                  </Stack>
                  <Group gap="sm" wrap="nowrap" align="center">
                    <Progress
                      value={((userStats.xp % 50) / 50) * 100}
                      size={14}
                      radius="xl"
                      bg="#f1f5f9"
                      style={{ flex: 1 }}
                      styles={{
                        section: {
                          background: "linear-gradient(90deg, #10b981 0%, #3b82f6 100%)",
                        }
                      }}
                    />
                    <Text size="12px" fw={700} c="dark.7">{Math.round(((userStats.xp % 50) / 50) * 100)}%</Text>
                  </Group>
                  <Text size="10px" fw={700} c="dimmed" ta="center">
                    {100 - Math.round(((userStats.xp % 50) / 50) * 100)}% lagi menuju <Text span c="teal.6" fw={800}>Level {userStats.level + 1}</Text>
                  </Text>
                </Stack>

              </Group>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 4 }}>
              <Stack gap={8} pl={{ base: 0, md: 15 }}>
                {currentFocus && (
                  <Box
                    p="5px 12px"
                    style={{
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #d1fae5 0%, #6ee7b7 100%)",
                      border: "1px solid #34d399",
                      cursor: "pointer",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      boxShadow: "0 10px 25px -5px rgba(16, 185, 129, 0.2)"
                    }}
                    onClick={() => router.push(`/auth/dashboard/course/week/${currentFocus.week}`)}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 15px 30px -5px rgba(16, 185, 129, 0.3)';
                      e.currentTarget.querySelector('.chevron-icon').style.transform = 'translateX(3px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(16, 185, 129, 0.2)';
                      e.currentTarget.querySelector('.chevron-icon').style.transform = 'none';
                    }}
                  >
                    <Group wrap="nowrap" align="center" gap="xs" justify="space-between" style={{ position: "relative", zIndex: 1 }}>
                      <Group wrap="nowrap" align="center" gap={8} style={{ flex: 1 }}>
                        <Box
                          w={32}
                          h={32}
                          style={{
                            borderRadius: "10px",
                            background: "rgba(255, 255, 255, 0.4)",
                            backdropFilter: "blur(12px)",
                            border: "1px solid rgba(255, 255, 255, 0.6)",
                            boxShadow: "0 8px 20px rgba(0, 0, 0, 0.05)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            position: "relative",
                            overflow: "hidden",
                            flexShrink: 0
                          }}
                        >
                          <IconStar size={16} color="#f59e0b" fill="#fbbf24" style={{ filter: "drop-shadow(0 0 8px rgba(245, 158, 11, 0.4))" }} />
                        </Box>
                        <Box>
                          <Text size="8px" fw={900} c="#065f46" tt="uppercase" ls={0.8} opacity={0.8}>Fokus Minggu {currentFocus.week}</Text>
                          <Text fw={900} size="11px" c="#065f46" lh={1.1} lineClamp={1} style={{ letterSpacing: "-0.2px" }}>{currentFocus.title}</Text>
                        </Box>
                      </Group>
                      <Box
                        className="click-indicator"
                        style={{
                          flexShrink: 0,
                          padding: "6px 12px",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.45)",
                          border: "1px solid rgba(255, 255, 255, 0.5)",
                          backdropFilter: "blur(4px)",
                          transition: "all 0.2s ease",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          boxShadow: "0 4px 10px rgba(0,0,0,0.03)"
                        }}
                      >
                        <Text size="11px" fw={900} c="#065f46">Buka</Text>
                        <IconChevronRight size={13} color="#065f46" className="chevron-icon" style={{ transition: "transform 0.2s ease" }} />
                      </Box>
                    </Group>
                  </Box>
                )}

                <Box
                  p="8px 12px"
                  style={{
                    borderRadius: "12px",
                    background: "linear-gradient(135deg, #dbeafe 0%, #93c5fd 100%)",
                    border: "1px solid #60a5fa",
                    cursor: "pointer",
                    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.2)"
                  }}
                  onClick={() => router.push(`/auth/dashboard/course`)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 15px 30px -5px rgba(59, 130, 246, 0.3)';
                    e.currentTarget.querySelector('.chevron-icon-all').style.transform = 'translateX(3px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(59, 130, 246, 0.2)';
                    e.currentTarget.querySelector('.chevron-icon-all').style.transform = 'none';
                  }}
                >
                  <Group wrap="nowrap" align="center" gap="xs" justify="space-between">
                    <Group wrap="nowrap" align="center" gap={8} style={{ flex: 1 }}>
                      <Box
                        w={32}
                        h={32}
                        style={{
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.4)",
                          backdropFilter: "blur(12px)",
                          border: "1px solid rgba(255, 255, 255, 0.6)",
                          boxShadow: "0 8px 20px rgba(0, 0, 0, 0.05)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          position: "relative",
                          overflow: "hidden",
                          flexShrink: 0
                        }}
                      >
                        <IconBook2 size={16} color="#2563eb" fill="#3b82f6" style={{ filter: "drop-shadow(0 0 8px rgba(37, 99, 235, 0.3))" }} />
                      </Box>
                      <Box>
                        <Text size="8px" fw={900} c="#1e3a8a" tt="uppercase" ls={0.8} opacity={0.8}>Semua Materi</Text>
                        <Text fw={900} size="11px" c="#1e3a8a" lh={1.1} style={{ letterSpacing: "-0.2px" }}>Materi, Tugas & Quiz</Text>
                      </Box>
                    </Group>
                    <Box
                      className="click-indicator-all"
                      style={{
                        flexShrink: 0,
                        padding: "6px 12px",
                        borderRadius: "10px",
                        background: "rgba(255, 255, 255, 0.45)",
                        border: "1px solid rgba(255, 255, 255, 0.5)",
                        backdropFilter: "blur(4px)",
                        transition: "all 0.2s ease",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        boxShadow: "0 4px 10px rgba(0,0,0,0.03)"
                      }}
                    >
                      <Text size="11px" fw={900} c="#1e3a8a">Lihat Semua</Text>
                      <IconChevronRight size={13} color="#1e3a8a" className="chevron-icon-all" style={{ transition: "transform 0.2s ease" }} />
                    </Box>
                  </Group>
                </Box>
              </Stack>
            </Grid.Col>

          </Grid>
        </Box>
      </Box>
      )}{/* end ENABLE_GAMIFICATION */}

      {/* ─── SECTION BAWAH: TASK SPLIT VIEW (CARDLESS - COMPACT) ─── */}
      <Grid gutter={12}>
        {/* Belum Selesai */}
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Box
            p="sm"
            style={{
              borderRadius: "20px",
              backgroundColor: "white",
              border: "1px solid #e2e8f0",
              height: "100%",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
            }}
          >
            <Group justify="space-between" mb="xs">
              <Group gap="xs">
                <Box w={10} h={10} bg="red.5" style={{ borderRadius: "50%", boxShadow: "0 0 0 3px #fee2e2" }} />
                <Title order={6} fw={900} c="gray.9" style={{ letterSpacing: "-0.5px" }}>Belum Selesai</Title>
              </Group>
              <Badge variant="light" color="red" size="sm" radius="xl" fw={900}>
                {sortedUncompleted.length}
              </Badge>
            </Group>

            <Stack gap="xs">
              {[
                { label: "Quiz", type: "quiz", color: "blue" },
                { label: "Tugas Coding", type: "code", color: "teal" },
                { label: "Materi", type: "read", color: "orange" }
              ].map((cat) => {
                const tasks = sortedUncompleted.filter(t => t.type === cat.type);
                if (tasks.length === 0) return null;

                const catId = `uncompleted-${cat.type}`;
                const isExpanded = expandedCats[catId];
                const visibleTasks = isExpanded ? tasks : tasks.slice(0, 1);
                const hasMore = tasks.length > 1;

                return (
                  <Stack key={cat.type} gap={4}>
                    <Text size="9px" fw={900} c="dimmed" tt="uppercase" ls={0.5}>{cat.label}</Text>

                    {visibleTasks.map((task) => {
                      const isActive = task.week === activeWeekNum;
                      return (
                        <Box
                          key={`${task.type}-${task.id}`}
                          p={6}
                          style={{
                            borderRadius: "12px",
                            backgroundColor: isActive ? "#f0fdf4" : "#f8fafc",
                            border: `1px solid ${isActive ? "#bdf2d5" : "#f1f5f9"}`,
                            transition: "all 0.2s ease",
                            cursor: "pointer"
                          }}
                          onClick={() => handleTaskClick(task)}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateX(2px)";
                            e.currentTarget.style.borderColor = isActive ? "#10b981" : "#3b82f6";
                            e.currentTarget.style.backgroundColor = "white";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "none";
                            e.currentTarget.style.borderColor = isActive ? "#bdf2d5" : "#e2e8f0";
                            e.currentTarget.style.backgroundColor = isActive ? "#f0fdf4" : "#f8fafc";
                          }}
                        >
                          <Group justify="space-between" wrap="nowrap" gap="xs">
                            <Group gap={8} wrap="nowrap" style={{ flex: 1 }}>
                              <ThemeIcon size={24} radius="md" variant="light" color={cat.color}>
                                {getIcon(task.type)}
                              </ThemeIcon>
                              <Stack gap={0} style={{ overflow: "hidden" }}>
                                <Text fw={800} size="xs" lh={1.1} c="dark.9" truncate>{task.title}</Text>
                                <Group gap={4}>
                                  <Text size="9px" fw={800} c={isActive ? "teal.7" : "dimmed"}>W{task.week}</Text>
                                  <Divider orientation="vertical" h={8} />
                                  <Text size="9px" c="red.6" fw={900}>⏰ {task.deadline}</Text>
                                </Group>
                              </Stack>
                            </Group>
                            <Box
                              style={{
                                padding: "4px 8px",
                                borderRadius: "8px",
                                background: isActive ? "#10b981" : "#3b82f6",
                                color: "white",
                                display: "flex",
                                alignItems: "center",
                                gap: "2px",
                                cursor: "pointer"
                              }}
                              onClick={() => handleTaskAction(task)}
                            >
                              <Text size="10px" fw={900}>Mulai</Text>
                              <IconChevronRight size={10} stroke={3} />
                            </Box>
                          </Group>
                        </Box>
                      );
                    })}
                    {hasMore && (
                      <Button
                        variant="subtle"
                        color="gray"
                        size="compact-xs"
                        h={20}
                        radius="xl"
                        onClick={() => toggleExpand(catId)}
                      >
                        <Text size="10px" fw={900}>{isExpanded ? "Sembunyikan" : `+${tasks.length - 1} lainnya`}</Text>
                      </Button>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          </Box>
        </Grid.Col>

        {/* Sudah Selesai */}
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Box
            p="sm"
            style={{
              borderRadius: "20px",
              backgroundColor: "white",
              border: "1px solid #e2e8f0",
              height: "100%",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)"
            }}
          >
            <Group justify="space-between" mb="xs">
              <Group gap="xs">
                <Box w={10} h={10} bg="teal.5" style={{ borderRadius: "50%", boxShadow: "0 0 0 3px #f0fdf4" }} />
                <Title order={6} fw={900} c="gray.9" style={{ letterSpacing: "-0.5px" }}>Sudah Selesai</Title>
              </Group>
              <Badge variant="light" color="teal" size="sm" radius="xl" fw={900}>
                {completedTasks.length}
              </Badge>
            </Group>

            <Stack gap="xs">
              {[
                { label: "Quiz", type: "quiz", color: "blue" },
                { label: "Tugas Coding", type: "code", color: "teal" },
                { label: "Materi", type: "read", color: "orange" }
              ].map((cat) => {
                const tasks = completedTasks.filter(t => t.type === cat.type);
                if (tasks.length === 0) return null;

                const catId = `completed-${cat.type}`;
                const isExpanded = expandedCats[catId];
                const visibleTasks = isExpanded ? tasks : tasks.slice(0, 1);
                const hasMore = tasks.length > 1;

                return (
                  <Stack key={cat.type} gap={4}>
                    <Text size="9px" fw={900} c="dimmed" tt="uppercase" ls={0.5}>{cat.label}</Text>

                    {visibleTasks.map((task) => (
                      <Box
                        key={`${task.type}-${task.id}`}
                        p={6}
                        style={{
                          borderRadius: "12px",
                          backgroundColor: "#f1f5f9",
                          border: "1px solid #e2e8f0",
                          transition: "all 0.2s ease",
                          cursor: "pointer",
                          opacity: 0.85
                        }}
                        onClick={() => handleTaskClick(task)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateX(2px)";
                          e.currentTarget.style.borderColor = "#10b981";
                          e.currentTarget.style.backgroundColor = "white";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "none";
                          e.currentTarget.style.borderColor = "#e2e8f0";
                          e.currentTarget.style.backgroundColor = "#f1f5f9";
                        }}
                      >
                        <Group justify="space-between" wrap="nowrap" gap="xs">
                          <Group gap={8} wrap="nowrap" style={{ flex: 1 }}>
                            <ThemeIcon size={24} radius="md" variant="light" color={cat.color}>
                              {getIcon(task.type)}
                            </ThemeIcon>
                            <Stack gap={0} style={{ overflow: "hidden" }}>
                              <Text fw={800} size="xs" lh={1.1} c="dark.9" truncate>{task.title}</Text>
                              <Group gap={4}>
                                <Text size="9px" fw={800} c="dimmed">W{task.week}</Text>
                                {ENABLE_SCORING && (
                                  <>
                                    <Divider orientation="vertical" h={8} />
                                    <Badge size="xs" variant="light" color="teal" h={14} px={4} style={{ fontSize: '8px' }} fw={900}>{task.score || 0} Pts</Badge>
                                  </>
                                )}
                              </Group>
                            </Stack>
                          </Group>
                          <ActionIcon
                            size="sm"
                            radius="md"
                            variant="filled"
                            color="teal.6"
                          >
                            <IconCheck size={14} stroke={3} />
                          </ActionIcon>
                        </Group>
                      </Box>
                    ))}
                    {hasMore && (
                      <Button
                        variant="subtle"
                        color="gray"
                        size="compact-xs"
                        h={20}
                        radius="xl"
                        onClick={() => toggleExpand(catId)}
                      >
                        <Text size="10px" fw={900}>{isExpanded ? "Sembunyikan" : `+${tasks.length - 1} lainnya`}</Text>
                      </Button>
                    )}
                  </Stack>
                );
              })}
            </Stack>
          </Box>
        </Grid.Col>
      </Grid>



      {/* ─── MODALS ─── */}
      <Modal
        opened={showStatsDetail}
        onClose={() => setShowStatsDetail(false)}
        withCloseButton={false}
        title={<Text fw={700} size="lg" c="dark.9">Detail Performance</Text>}
        centered
        radius={24}
        styles={{
          header: { borderBottom: "1px solid #e9ecef", paddingBottom: 12 },
          body: { paddingTop: 16 },
        }}
      >
        <Stack gap="md">
          {/* Kognitif Section */}
          <Paper withBorder p="sm" radius="lg" bg="#fffbeb" style={{ borderLeft: "4px solid #f59e0b" }}>
            <Group justify="space-between" mb={4}>
              <Text size="xs" fw={700} c="orange.8" tt="uppercase">Kognitif (80%)</Text>
              <Text size="sm" fw={700} c="orange.9">{userStats.cognitive}/100</Text>
            </Group>
            <Progress value={userStats.cognitive} color="orange" size="sm" radius="xl" mb="xs" />
            <Text size="10px" c="dark.6" fw={600}>
              Rata-rata dari Skor Coding, Skor Quiz, dan Usaha Mencoba Ulang (Retry Effort).
            </Text>
          </Paper>

          {/* Keaktifan Section */}
          <Paper withBorder p="sm" radius="lg" bg="#ecfdf5" style={{ borderLeft: "4px solid #10b981" }}>
            <Group justify="space-between" mb={4}>
              <Text size="xs" fw={700} c="teal.8" tt="uppercase">Keaktifan (20%)</Text>
              <Text size="sm" fw={700} c="teal.9">{userStats.active}/100</Text>
            </Group>
            <Progress value={userStats.active} color="teal" size="sm" radius="xl" mb="xs" />

            <Grid gutter="xs">
              <Grid.Col span={6}>
                <Paper withBorder p={6} radius="md" bg="white">
                  <Text size="9px" fw={800} c="dimmed">PRAKTIK</Text>
                  <Text size="xs" fw={700}>Consistency & Speed Bonus</Text>
                </Paper>
              </Grid.Col>
              <Grid.Col span={6}>
                <Paper withBorder p={6} radius="md" bg="white">
                  <Text size="9px" fw={800} c="dimmed">QUIZ</Text>
                  <Text size="xs" fw={700}>Participation & Speed Bonus</Text>
                </Paper>
              </Grid.Col>
            </Grid>
          </Paper>

          <Divider label="Formula Perhitungan XP" labelPosition="center" />
          <Paper p="xs" radius="md" bg="blue.0" style={{ border: '1px dashed var(--mantine-color-blue-4)' }}>
            <Text size="11px" fw={700} ta="center" c="blue.8" ff="monospace">
              XP = (Kognitif × 0.8) + (Keaktifan × 0.2)
            </Text>
          </Paper>

          <Text size="xs" fw={600} c="dark.4" ta="center" px="md">
            Materi yang selesai dibaca memberikan indikator progres, sedangkan XP diperoleh dari aktivitas Praktik dan Quiz.
          </Text>

          <Button variant="filled" color="teal.7" radius="xl" fullWidth onClick={() => setShowStatsDetail(false)}>
            Tutup Detail
          </Button>
        </Stack>
      </Modal>

      <Modal
        opened={kalenderModal !== null}
        onClose={() => setKalenderModal(null)}
        title={
          <Group gap="xs">
            <ThemeIcon variant="light" color="teal" radius="md">
              <IconCalendar size={18} />
            </ThemeIcon>
            <Text fw={700} size="xl" c="gray.9" style={{ letterSpacing: "-0.5px" }}>
              Agenda {kalenderModal?.date} {currentMonthName} {currentYear}
            </Text>
          </Group>
        }
        centered
        radius={28}
        size="md"
        padding="xl"
        overlayProps={{ backgroundOpacity: 0.55, blur: 8 }}
        styles={{
          header: { backgroundColor: "transparent" },
          content: {
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(10px)",
            boxShadow: "0 24px 48px -12px rgba(0, 0, 0, 0.18)"
          }
        }}
      >
        {kalenderModal && (
          <Stack gap="md">
            {kalenderModal.events.map((event, idx) => {
              // Determine badge color: opening (yellow), deadline (red), otherwise by type
              const typeColor = event.isOpening ? 'yellow' : event.isDeadline ? 'red' : (event.type === 'quiz' ? 'blue' : event.type === 'code' ? 'teal' : 'gray');
              return (
                <Paper
                  key={idx}
                  p="sm"
                  radius="16px"
                  withBorder
                  style={{
                    backgroundColor: '#f8fafc',
                    borderColor: '#e2e8f0',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleEventClick(event)}
                >
                  <Group direction="column" spacing="xs">
                    <Group justify="space-between" align="center">
                      <Group align="center" gap={8}>
                        <Badge size="xs" variant="dot" color={typeColor} styles={{ label: { fontWeight: 800 } }}>{event.isOpening ? 'AKSES' : event.isDeadline ? 'DEADLINE' : (event.type || '').toUpperCase()}</Badge>
                        {event.isDone && <Badge size="xs" variant="filled" color="teal">LULUS</Badge>}
                      </Group>
                    </Group>

                    <Text fw={800} size="md" c="dark.9">{event.label}</Text>

                    <Stack spacing={4}>
                      {/* Opening point: show only access date/time */}
                      {event.isOpening && (
                        <>
                          {event.eventISO && <Text size="sm">Tanggal Bisa Diakses: <Text span fw={800}>{dayjs(event.eventISO).format('D MMM YYYY')}</Text></Text>}
                          {event.time && <Text size="sm">Jam Bisa Diakses: <Text span fw={800}>{event.time}</Text></Text>}
                        </>
                      )}

                      {/* Done point: show only score and work timestamp */}
                      {event.isDone && (
                        <>
                          {(event.score !== undefined && event.score !== null) && <Text size="sm">Nilai / Score: <Text span fw={800}>{event.score}</Text></Text>}
                          {event.eventISO && <Text size="sm">Tanggal Pengerjaan: <Text span fw={800}>{dayjs(event.eventISO).format('D MMM YYYY')}</Text></Text>}
                          {event.time && <Text size="sm">Jam Pengerjaan: <Text span fw={800}>{event.time}</Text></Text>}
                        </>
                      )}

                      {/* Deadline point: show only deadline date/time */}
                      {event.isDeadline && (
                        <>
                          {event.formattedDeadline && <Text size="sm">Tanggal Deadline: <Text span fw={800}>{event.formattedDeadline.split(' - ')[0]}</Text></Text>}
                          {event.deadlineISO && <Text size="sm">Jam Deadline: <Text span fw={800}>{dayjs(event.deadlineISO).format('HH:mm')}</Text></Text>}
                        </>
                      )}
                    </Stack>
                  </Group>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Modal>


      <Modal
        opened={detailModal !== null}
        onClose={() => setDetailModal(null)}
        withCloseButton={false}
        centered
        radius={24}
        size="md"
        padding={0}
        overlayProps={{ backgroundOpacity: 0.4, blur: 4 }}
        styles={{
          content: {
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.8)",
            boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
          }
        }}
      >
        {detailModal && (() => {
          const isQuiz = detailModal.type === "quiz";
          const isCode = detailModal.type === "code";
          const isRead = detailModal.type === "read";

          const iconType = isQuiz ? <IconQuestionMark size={24} stroke={3} /> : isCode ? <IconCode size={24} stroke={2.5} /> : <IconBook2 size={24} stroke={2.5} />;
          const gradient = isCode ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : isQuiz ? "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)" : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)";
          const lightBg = isCode ? "#ecfdf5" : isQuiz ? "#eff6ff" : "#fffbeb";
          const mainColor = isCode ? "teal" : isQuiz ? "blue" : "orange";

          return (
            <Box>
              {/* Header Gradient Area */}
              <Box
                p="xl"
                style={{
                  background: gradient,
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                {/* Background Pattern / Shapes */}
                <Box style={{ position: "absolute", top: -20, right: -20, opacity: 0.2 }}>
                  <IconAward size={140} stroke={1.5} />
                </Box>

                <Stack gap="xs" style={{ position: "relative", zIndex: 2 }}>
                  <Group gap={8}>
                    <ThemeIcon variant="white" color={mainColor} size="lg" radius="xl" style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                      {iconType}
                    </ThemeIcon>
                    <Badge variant="white" color={mainColor} fw={900} size="sm" radius="sm">
                      {isQuiz ? "HASIL KUIS" : isCode ? "HASIL TUGAS CODING" : "HASIL MATERI"}
                    </Badge>
                  </Group>
                  <Title order={3} c="white" fw={900} mt="sm" style={{ textShadow: "0 2px 10px rgba(0,0,0,0.1)", letterSpacing: "-0.5px" }}>
                    {detailModal.title}
                  </Title>
                </Stack>
              </Box>

              {/* Body Area */}
              <Box p="xl" bg="white">
                <Stack gap="xl">
                  {/* Score Card for Quiz/Code */}
                  {!isRead ? (
                    <Stack gap="md">
                      {ENABLE_SCORING && (
                        <Grid gutter="md">
                          <Grid.Col span={ENABLE_GAMIFICATION ? 6 : 12}>
                            <Paper p="md" radius="xl" bg={lightBg} style={{ border: `1px solid var(--mantine-color-${mainColor}-2)`, height: "100%" }}>
                              <Stack gap={4} align="center" justify="center" h="100%">
                                <Text size="10px" fw={900} c={`${mainColor}.7`} tt="uppercase" ls={1}>Skor Utama</Text>
                                <Text fw={900} size={42} lh={1} c={`${mainColor}.9`}>{detailModal.cognitive || 0}</Text>
                              </Stack>
                            </Paper>
                          </Grid.Col>
                          {ENABLE_GAMIFICATION && (
                            <Grid.Col span={6}>
                              <Paper p="md" radius="xl" bg={lightBg} style={{ border: `1px solid var(--mantine-color-${mainColor}-2)`, height: "100%" }}>
                                <Stack gap={4} align="center" justify="center" h="100%">
                                  <Text size="10px" fw={900} c={`${mainColor}.7`} tt="uppercase" ls={1}>Speed Bonus</Text>
                                  <Group gap={6} align="flex-end" justify="center">
                                    <Text fw={900} size={42} lh={1} c={`${mainColor}.9`}>+{detailModal.active || 0}</Text>
                                    <IconBolt size={24} color={`var(--mantine-color-${mainColor}-5)`} style={{ marginBottom: 6 }} />
                                  </Group>
                                </Stack>
                              </Paper>
                            </Grid.Col>
                          )}
                        </Grid>
                      )}
                      {!isRead && (
                        <Box mt="xs">
                          <Text fw={600}>Informasi Aktivitas</Text>
                          {ENABLE_SCORING && (
                            <>
                              <Text>Nilai Diperoleh: {detailModal.score}</Text>
                              <Text>Score: {detailModal.score}</Text>
                            </>
                          )}
                          {ENABLE_GAMIFICATION && ENABLE_SCORING && <Text>XP: {detailModal.xp}</Text>}
                          <Text>Status: {detailModal.status}</Text>
                          <Text>Deadline: {detailModal.deadlineDate} {detailModal.deadlineTime}</Text>
                          <Text>Tanggal Pengumpulan: {detailModal.submissionDate}</Text>
                          <Text>Jam Pengumpulan: {detailModal.submissionTime}</Text>
                          <Text>Terakhir Dikerjakan: {detailModal.lastActivity}</Text>
                        </Box>
                      )}
                      {isRead && (
                        <Box mt="xs">
                          <Text fw={600}>Progres Materi</Text>
                          <Text>Status: {detailModal.progressStatus}</Text>
                          <Text>Persentase: {detailModal.progressPercent}%</Text>
                          {ENABLE_GAMIFICATION && ENABLE_SCORING && <Text>XP: {detailModal.xp}</Text>}
                          <Text>Terakhir Diakses: {detailModal.lastAccess}</Text>
                        </Box>
                      )}
                    </Stack>
                  ) : (
                    <Paper p="lg" radius="xl" bg={lightBg} style={{ border: `1px solid var(--mantine-color-${mainColor}-2)` }}>
                      <Group gap="md" align="center" justify="center">
                        <ThemeIcon size={48} radius="xl" color="orange" variant="light">
                          <IconCheck size={28} stroke={3} />
                        </ThemeIcon>
                        <Stack gap={0}>
                          <Text size="sm" fw={800} c="orange.7" tt="uppercase" ls={1}>Status Materi</Text>
                          <Text fw={900} size={20} c="orange.9">Selesai Dibaca</Text>
                        </Stack>
                      </Group>
                    </Paper>
                  )}

                  {/* Total XP Bar (if not read) */}
                  {!isRead && ENABLE_GAMIFICATION && ENABLE_SCORING && (
                    <Box>
                      <Group justify="space-between" mb={10}>
                        <Text size="sm" fw={800} c="dark.9">Total XP Didapat</Text>
                        <Group gap={4}>
                          <IconAward size={20} color="#f59e0b" fill="#f59e0b" style={{ filter: "drop-shadow(0 2px 4px rgba(245,158,11,0.3))" }} />
                          <Text fw={900} size={24} c="dark.9" lh={1}>{detailModal.score || 0}</Text>
                          <Text fw={800} size="xs" c="dimmed" style={{ alignSelf: "flex-end", marginBottom: 2 }}>Pts</Text>
                        </Group>
                      </Group>
                      <Progress
                        value={100}
                        color={mainColor}
                        size="xl"
                        radius="xl"
                        striped
                        animated
                        bg="gray.1"
                      />
                    </Box>
                  )}

                  <Button
                    variant="light"
                    color={mainColor}
                    radius="xl"
                    size="lg"
                    fullWidth
                    fw={800}
                    onClick={() => setDetailModal(null)}
                    style={{ transition: "all 0.2s" }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    Tutup
                  </Button>
                </Stack>
              </Box>
            </Box>
          );
        })()}
      </Modal>

      <Modal
        opened={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={
          <Group gap="xs">
            <ThemeIcon variant="light" color="indigo" radius="md">
              <IconDownload size={18} />
            </ThemeIcon>
            <Text fw={800} size="xl" c="gray.9" style={{ letterSpacing: "-0.5px" }}>
              Export Calendar (ICS)
            </Text>
          </Group>
        }
        centered
        radius={28}
        size="md"
        padding="xl"
        overlayProps={{ backgroundOpacity: 0.55, blur: 8 }}
        styles={{
          header: { backgroundColor: "transparent" },
          content: {
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(10px)",
            boxShadow: "0 24px 48px -12px rgba(0, 0, 0, 0.18)"
          }
        }}
      >
        <Stack gap="md">
          <Text size="sm" c="gray.7" lh={1.5}>
            Gunakan URL ICS berikut untuk mengimpor atau menyinkronkan kalender SEKTI ke Google Calendar, Outlook, Apple Calendar, dan aplikasi kalender lainnya.
          </Text>

          {isLoading ? (
            <Text size="sm" c="dimmed" ta="center">Memuat data kalender...</Text>
          ) : stats?.totalEventsCount === 0 ? (
            <Paper p="md" radius="lg" withBorder bg="red.0" style={{ borderColor: "var(--mantine-color-red-3)" }}>
              <Group gap="xs" wrap="nowrap">
                <IconInfoCircle size={20} color="var(--mantine-color-red-6)" />
                <Text size="sm" fw={700} c="red.9">
                  Tidak ada data kalender yang dapat diekspor.
                </Text>
              </Group>
            </Paper>
          ) : (
            <>
              <TextInput
                label="URL Kalender ICS"
                value={icsUrl}
                readOnly
                radius="md"
                rightSection={
                  <ActionIcon onClick={handleCopyUrl} variant="subtle" color="indigo">
                    <IconCopy size={16} />
                  </ActionIcon>
                }
                styles={{
                  input: {
                    backgroundColor: "#f8fafc",
                    fontWeight: 500,
                    color: "#475569",
                    cursor: "default"
                  }
                }}
              />

              <Group gap="sm" mt="md">
                <Button
                  onClick={handleCopyUrl}
                  variant="outline"
                  color="indigo"
                  radius="xl"
                  style={{ flex: 1 }}
                  leftSection={<IconCopy size={16} />}
                >
                  Copy URL
                </Button>
                <Button
                  onClick={handleDownloadIcs}
                  variant="filled"
                  color="indigo"
                  radius="xl"
                  style={{ flex: 1 }}
                  leftSection={<IconDownload size={16} />}
                >
                  Download .ics
                </Button>
              </Group>
            </>
          )}
          {/* Button Tutup removed as requested */}
        </Stack>
      </Modal>

      {/* Event Detail Modal (opened when a single calendar dot/event is clicked) */}
      <Modal
        opened={eventDetailModal}
        onClose={() => { setSelectedEvent(null); setEventDetailModal(false); }}
        title={<Text fw={700} size="lg" c="dark.9">Detail Aktivitas</Text>}
        centered
        radius={20}
        size="sm"
      >
        {selectedEvent && (
          <Box p="md">
            <Stack gap="sm">
              <Group align="center" position="apart">
                <Group>
                  <ThemeIcon color={selectedEvent.type === 'quiz' ? 'blue' : selectedEvent.type === 'code' ? 'teal' : 'orange'} radius="md">
                    {selectedEvent.type === 'quiz' ? <IconQuestionMark size={16} /> : selectedEvent.type === 'code' ? <IconCode size={16} /> : <IconBook2 size={16} />}
                  </ThemeIcon>
                  <Text fw={800}>{selectedEvent.label}</Text>
                </Group>
                {selectedEvent.isDeadline && <Badge color="red" variant="light">Deadline</Badge>}
              </Group>

              <Stack spacing={6} mt="sm">
                {/* Opening (access) point: show only access date/time */}
                {selectedEvent.isOpening && (
                  <>
                    <Text size="sm">Nama aktivitas: <Text span fw={800}>{selectedEvent.label}</Text></Text>
                    {selectedEvent.eventISO && <Text size="sm">Tanggal Bisa Diakses: <Text span fw={800}>{dayjs(selectedEvent.eventISO).format('D MMM YYYY')}</Text></Text>}
                    {selectedEvent.time && <Text size="sm">Jam Bisa Diakses: <Text span fw={800}>{selectedEvent.time}</Text></Text>}
                  </>
                )}

                {/* Done point: show only score and work timestamp */}
                {selectedEvent.isDone && (
                  <>
                    {(selectedEvent.score !== undefined && selectedEvent.score !== null) && <Text size="sm">Nilai / Score: <Text span fw={800}>{selectedEvent.score}</Text></Text>}
                    {selectedEvent.eventISO && <Text size="sm">Tanggal Pengerjaan: <Text span fw={800}>{dayjs(selectedEvent.eventISO).format('D MMM YYYY')}</Text></Text>}
                    {selectedEvent.time && <Text size="sm">Jam Pengerjaan: <Text span fw={800}>{selectedEvent.time}</Text></Text>}
                  </>
                )}

                {/* Deadline point: show only deadline date/time */}
                {selectedEvent.isDeadline && (
                  <>
                    {selectedEvent.deadlineISO && <Text size="sm">Tanggal Deadline: <Text span fw={800}>{dayjs(selectedEvent.deadlineISO).format('D MMM YYYY')}</Text></Text>}
                    {selectedEvent.deadlineISO && <Text size="sm">Jam Deadline: <Text span fw={800}>{dayjs(selectedEvent.deadlineISO).format('HH:mm')}</Text></Text>}
                  </>
                )}
              </Stack>

              <Button fullWidth radius="md" mt="md" onClick={() => { setSelectedEvent(null); setEventDetailModal(false); }}>Tutup</Button>
            </Stack>
          </Box>
        )}
      </Modal>

      <Modal
        opened={taskDetailModal}
        onClose={() => setTaskDetailModal(false)}
        withCloseButton={false}
        centered
        radius={24}
        size="md"
        padding={0}
        overlayProps={{ backgroundOpacity: 0.4, blur: 4 }}
        styles={{
          content: {
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.8)",
            boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
          }
        }}
      >
        {selectedTask && (() => {
          const isQuiz = selectedTask.type === "quiz";
          const isCode = selectedTask.type === "code";
          const isRead = selectedTask.type === "read";

          const iconType = isQuiz ? <IconQuestionMark size={24} stroke={3} /> : isCode ? <IconCode size={24} stroke={2.5} /> : <IconBook2 size={24} stroke={2.5} />;
          const gradient = isCode ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" : isQuiz ? "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)" : "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)";
          const lightBg = isCode ? "#ecfdf5" : isQuiz ? "#eff6ff" : "#f0fdf4";
          const mainColor = isCode ? "teal" : isQuiz ? "blue" : "teal";
          const score = selectedTask.score ?? selectedTask.nilai ?? 0;
          
          const submissionDate = selectedTask.submissionISO ? dayjs(selectedTask.submissionISO).format('D MMM YYYY') : (selectedTask.submission ? dayjs(selectedTask.submission).format('D MMM YYYY') : '-');
          const submissionTime = selectedTask.submissionISO ? dayjs(selectedTask.submissionISO).format('HH:mm') : (selectedTask.time ?? (selectedTask.submission ? dayjs(selectedTask.submission).format('HH:mm') : '-'));
          const deadlineFormatted = selectedTask.deadlineISO ? dayjs(selectedTask.deadlineISO).format('D MMM YYYY - HH:mm') : (selectedTask.deadline ?? '-');

          const accessDate = selectedTask.lastAccessedISO ? dayjs(selectedTask.lastAccessedISO).format('D MMM YYYY') : (selectedTask.lastAccessed ? dayjs(selectedTask.lastAccessed).format('D MMM YYYY') : (selectedTask.lastActivityISO ? dayjs(selectedTask.lastActivityISO).format('D MMM YYYY') : (selectedTask.lastActivity ? dayjs(selectedTask.lastActivity).format('D MMM YYYY') : '-')));
          const accessTime = selectedTask.lastAccessedISO ? dayjs(selectedTask.lastAccessedISO).format('HH:mm') : (selectedTask.lastAccessed ? dayjs(selectedTask.lastAccessed).format('HH:mm') : (selectedTask.lastActivityISO ? dayjs(selectedTask.lastActivityISO).format('HH:mm') : (selectedTask.lastActivity ? dayjs(selectedTask.lastActivity).format('HH:mm') : '-')));

          return (
            <Box>
              <Box
                p="xl"
                style={{
                  background: gradient,
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                <Box style={{ position: "absolute", top: -20, right: -20, opacity: 0.2 }}>
                  <IconAward size={140} stroke={1.5} />
                </Box>
                <Stack gap="xs" style={{ position: "relative", zIndex: 2 }}>
                  <Group gap={8}>
                    <ThemeIcon variant="white" color={mainColor} size="lg" radius="xl" style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                      {iconType}
                    </ThemeIcon>
                    <Badge variant="white" color={mainColor} fw={900} size="sm" radius="sm">
                      {isQuiz ? "DETAIL KUIS" : isCode ? "DETAIL TUGAS CODING" : "DETAIL MATERI"}
                    </Badge>
                  </Group>
                  <Title order={3} c="white" fw={900} mt="sm" style={{ textShadow: "0 2px 10px rgba(0,0,0,0.1)", letterSpacing: "-0.5px" }}>
                    {selectedTask.title}
                  </Title>
                </Stack>
              </Box>

              <Box p="xl" bg="white">
                <Stack gap="xl">
                  {isRead ? (
                    <Stack align="center" gap="xs" py="md">
                      <Box w={120} h={120}>
                        <Lottie animationData={successAnimation} loop={false} />
                      </Box>
                      <Text
                        fw={900}
                        size="xl"
                        ta="center"
                        tt="uppercase"
                        ls={1}
                        style={{
                          background: "linear-gradient(135deg, #10b981 0%, #3b82f6 100%)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent"
                        }}
                      >
                        Completed
                      </Text>
                      <Text size="sm" c="gray.6" ta="center" fw={600}>
                        Materi telah selesai dibaca
                      </Text>
                    </Stack>
                  ) : (
                    <Stack gap="md">
                      <Paper p="md" radius="xl" bg={lightBg} style={{ border: `1px solid var(--mantine-color-${mainColor}-2)` }}>
                        <Stack gap={4} align="center" justify="center">
                          <Text size="10px" fw={900} c={`${mainColor}.7`} tt="uppercase" ls={1}>Nilai Diperoleh</Text>
                          <Text fw={900} size={42} lh={1} c={`${mainColor}.9`}>{score}</Text>
                        </Stack>
                      </Paper>

                      <Box mt="xs">
                        <Text fw={700} size="sm" mb="xs" c="dark.9">Informasi Aktivitas</Text>
                        <Stack gap={6}>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed" fw={600}>Kelas</Text>
                            <Text size="sm" fw={800}>{selectedTask.class || '-'}</Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed" fw={600}>Status</Text>
                            <Badge color="teal" variant="light">{selectedTask.status ?? (selectedTask.submission ? "Selesai" : "Selesai")}</Badge>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed" fw={600}>Waktu Dikerjakan</Text>
                            <Text size="sm" fw={800}>
                              {submissionDate !== '-' ? `${submissionDate}, ${submissionTime}` : '-'}
                            </Text>
                          </Group>
                          <Group justify="space-between">
                            <Text size="sm" c="dimmed" fw={600}>Deadline {isQuiz ? 'Quiz' : 'Tugas Coding'}</Text>
                            <Text size="sm" fw={800} c="red.6">
                              {deadlineFormatted}
                            </Text>
                          </Group>
                        </Stack>
                      </Box>
                    </Stack>
                  )}

                  <Button
                    variant="light"
                    color={mainColor}
                    radius="xl"
                    size="lg"
                    fullWidth
                    fw={800}
                    onClick={() => setTaskDetailModal(false)}
                    style={{ transition: "all 0.2s" }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    Tutup
                  </Button>
                </Stack>
              </Box>
            </Box>
          );
        })()}
      </Modal>
    </Container>
  );
}
