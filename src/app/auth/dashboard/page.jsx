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
  IconDownload, IconFilter, IconTrophy, IconArrowUpRight, IconCopy, IconX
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
  // New calendar event detail state removed
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const toggleExpand = (id) => setExpandedCats(prev => ({ ...prev, [id]: !prev[id] }));

  const goWorkspace = () => router.push("/auth/dashboard/workspace");
  const goCourse = () => router.push("/auth/dashboard/course");

  const handleTaskAction = (task, e) => {
    if (e) e.stopPropagation();
    // Membuka modal detail terlebih dahulu sebelum navigasi (sesuai request)
    const isDone = !!task.submission || task.status === "Selesai" || task.progressStatus === "completed" || task.score !== undefined;
    if (isDone) {
      setDetailModal(task);
    } else {
      setSelectedTask(task);
      setTaskDetailModal(true);
    }
  };

  const handleTaskClick = (task) => {
    const isDone = !!task.submission || task.status === "Selesai" || task.progressStatus === "completed" || task.score !== undefined;
    if (isDone) {
      setDetailModal(task);
    } else {
      setSelectedTask(task);
      setTaskDetailModal(true);
    }
  };

  // Fungsi navigasi yang dipicu dari dalam modal "Mulai Kerjakan"
  const startWorking = (task) => {
    try {
      if (task.type === 'read' && task.slug) {
        trackInteraction(`dashboard:open-material:${task.slug}`, `Open material ${task.title}`);
      }
      if (task.type === 'quiz' && task.quizId) {
        trackInteraction(`dashboard:open-quiz:${task.quizId}`, `Open quiz ${task.title}`);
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

  // Calendar event click handler removed as kalenderModal handles everything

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
            h={280}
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

            <Group gap={0} align="center" wrap="nowrap" h={170} justify="center" mt={25}>
              <Box w={140} h={140} pos="relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusMateriData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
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
            h={280}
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

            <Box h={170} mt={25}>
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
            h={280}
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
              {calendarDays.map(({ id, date, isToday, isCurrentWeek, events }) => {
                const quizEvent = events.find(e => e.type === "quiz");
                const codeEvent = events.find(e => e.type === "code");

                const hasQuiz = !!quizEvent;
                const quizDone = quizEvent?.isDone;
                const quizOverdue = !quizDone && quizEvent?.deadlineISO && dayjs().isAfter(dayjs(quizEvent.deadlineISO));

                const hasCode = !!codeEvent;
                const codeDone = codeEvent?.isDone;
                const codeOverdue = !codeDone && codeEvent?.deadlineISO && dayjs().isAfter(dayjs(codeEvent.deadlineISO));

                return (
                  <Center
                    key={id}
                    h="26px"
                    style={{
                      borderRadius: 8,
                      backgroundColor: isToday ? "#3b82f6" : isCurrentWeek ? "#f8fafc" : "transparent",
                      color: isToday ? "white" : "#334155",
                      fontWeight: isToday || events.length > 0 ? 900 : 700,
                      cursor: events.length > 0 ? "pointer" : "default",
                      transition: "all 0.2s",
                    }}
                    onClick={() => {
                      const deduped = (() => {
                        const m = new Map();
                        for (const ev of events) {
                          const k = `${ev.type}:${ev.label}:${ev.deadlineISO || ev.eventISO || ''}`;
                          if (!m.has(k)) m.set(k, ev);
                        }
                        return Array.from(m.values());
                      })();
                      if (deduped.length > 0) {
                        setKalenderModal({ date, events: deduped });
                      }
                    }}
                  >
                    <Stack gap={1} align="center" justify="center" style={{ width: '100%' }}>
                      <Text size="9px" lh={1}>{date}</Text>
                      {(hasQuiz || hasCode) && (
                        <Group gap={2} wrap="nowrap" justify="center" align="center" style={{ minHeight: '8px' }}>
                          {hasQuiz && (
                            quizDone ? (
                              <IconCheck key="quiz-check" size={7} color={isToday ? "white" : "#3b82f6"} stroke={4} />
                            ) : (
                              <Box
                                key="quiz-dot"
                                w={4}
                                h={4}
                                style={{
                                  borderRadius: "50%",
                                  backgroundColor: isToday ? "white" : (quizOverdue ? "#ef4444" : "#3b82f6"),
                                }}
                              />
                            )
                          )}
                          {hasCode && (
                            codeDone ? (
                              <IconCheck key="code-check" size={7} color={isToday ? "white" : "#10b981"} stroke={4} />
                            ) : (
                              <Box
                                key="code-dot"
                                w={4}
                                h={4}
                                style={{
                                  borderRadius: "50%",
                                  backgroundColor: isToday ? "white" : (codeOverdue ? "#ef4444" : "#10b981"),
                                }}
                              />
                            )
                          )}
                        </Group>
                      )}
                    </Stack>
                  </Center>
                );
              })}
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
            p="md"
            style={{
              borderRadius: "24px",
              backgroundColor: "white",
              border: "1px solid #f1f5f9",
              height: "100%",
              boxShadow: "0 4px 20px rgba(0,0,0,0.02)",
              position: "relative",
              overflow: "hidden"
            }}
          >
            {/* Subtle background glow */}
            <Box style={{ position: "absolute", top: -30, left: -30, width: 80, height: 80, borderRadius: "50%", background: "rgba(239, 68, 68, 0.03)", filter: "blur(30px)", pointerEvents: "none" }} />
            
            <Group justify="space-between" mb="md" style={{ position: "relative", zIndex: 1 }}>
              <Group gap="xs">
                <Box w={12} h={12} bg="red.5" style={{ borderRadius: "4px", boxShadow: "0 2px 8px rgba(239, 68, 68, 0.3)" }} />
                <Title order={6} fw={900} c="gray.9" style={{ letterSpacing: "-0.5px", fontSize: "14px" }}>Belum Selesai</Title>
              </Group>
              <Badge variant="light" color="red" size="sm" radius="xl" fw={900} styles={{ label: { fontSize: '10px' } }}>
                {sortedUncompleted.length} Tugas
              </Badge>
            </Group>

            <Stack gap="sm" style={{ position: "relative", zIndex: 1 }}>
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
                  <Stack key={cat.type} gap={6}>
                    <Text size="10px" fw={900} c="gray.5" tt="uppercase" ls={1} mb={2}>{cat.label}</Text>

                    {visibleTasks.map((task) => {
                      const isActive = task.week === activeWeekNum;
                      return (
                        <Box
                          key={`${task.type}-${task.id}`}
                          p={10}
                          style={{
                            borderRadius: "16px",
                            backgroundColor: isActive ? "#f0fdf4" : "#f8fafc",
                            border: `1px solid ${isActive ? "#bdf2d5" : "#f1f5f9"}`,
                            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                            cursor: "pointer",
                            boxShadow: isActive ? "0 4px 12px rgba(16, 185, 129, 0.05)" : "none"
                          }}
                          onClick={() => handleTaskClick(task)}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = "translateX(4px)";
                            e.currentTarget.style.borderColor = isActive ? "#10b981" : "#3b82f6";
                            e.currentTarget.style.backgroundColor = "white";
                            e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.04)";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = "none";
                            e.currentTarget.style.borderColor = isActive ? "#bdf2d5" : "#f1f5f9";
                            e.currentTarget.style.backgroundColor = isActive ? "#f0fdf4" : "#f8fafc";
                            e.currentTarget.style.boxShadow = isActive ? "0 4px 12px rgba(16, 185, 129, 0.05)" : "none";
                          }}
                        >
                          <Group justify="space-between" wrap="nowrap" gap="xs">
                            <Group gap={10} wrap="nowrap" style={{ flex: 1 }}>
                              <ThemeIcon size={32} radius="10px" variant="light" color={cat.color} style={{ background: `var(--mantine-color-${cat.color}-1)` }}>
                                {getIcon(task.type)}
                              </ThemeIcon>
                              <Stack gap={0} style={{ overflow: "hidden" }}>
                                <Text fw={900} size="xs" lh={1.2} c="dark.9" truncate style={{ letterSpacing: "-0.2px" }}>{task.title}</Text>
                                <Group gap={4} mt={2}>
                                  <Badge size="xs" variant="outline" color={isActive ? "teal.6" : "gray.5"} h={14} px={4} fw={900} style={{ fontSize: '8px', borderStyle: 'dashed' }}>W{task.week}</Badge>
                                  <Divider orientation="vertical" h={8} />
                                  <Text size="10px" c="red.6" fw={900}>⏰ {task.deadline}</Text>
                                </Group>
                              </Stack>
                            </Group>
                            <Box
                              style={{
                                padding: "6px 12px",
                                borderRadius: "10px",
                                background: isActive ? "#10b981" : "#3b82f6",
                                color: "white",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                                cursor: "pointer",
                                boxShadow: `0 4px 10px ${isActive ? "#10b981" : "#3b82f6"}44`
                              }}
                              onClick={(e) => handleTaskAction(task, e)}
                            >
                              <Text size="10px" fw={900}>Mulai</Text>
                              <IconChevronRight size={10} stroke={4} />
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
                        h={24}
                        radius="xl"
                        onClick={() => toggleExpand(catId)}
                        style={{ alignSelf: 'center' }}
                      >
                        <Text size="10px" fw={900} c="gray.5">{isExpanded ? "Sembunyikan" : `+${tasks.length - 1} lainnya`}</Text>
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
            p="md"
            style={{
              borderRadius: "24px",
              backgroundColor: "white",
              border: "1px solid #f1f5f9",
              height: "100%",
              boxShadow: "0 4px 20px rgba(0,0,0,0.02)",
              position: "relative",
              overflow: "hidden"
            }}
          >
            {/* Subtle background glow */}
            <Box style={{ position: "absolute", top: -30, left: -30, width: 80, height: 80, borderRadius: "50%", background: "rgba(16, 185, 129, 0.03)", filter: "blur(30px)", pointerEvents: "none" }} />
            
            <Group justify="space-between" mb="md" style={{ position: "relative", zIndex: 1 }}>
              <Group gap="xs">
                <Box w={12} h={12} bg="teal.5" style={{ borderRadius: "4px", boxShadow: "0 2px 8px rgba(16, 185, 129, 0.3)" }} />
                <Title order={6} fw={900} c="gray.9" style={{ letterSpacing: "-0.5px", fontSize: "14px" }}>Sudah Selesai</Title>
              </Group>
              <Badge variant="light" color="teal" size="sm" radius="xl" fw={900} styles={{ label: { fontSize: '10px' } }}>
                {completedTasks.length} Tugas
              </Badge>
            </Group>

            <Stack gap="sm" style={{ position: "relative", zIndex: 1 }}>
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
                  <Stack key={cat.type} gap={6}>
                    <Text size="10px" fw={900} c="gray.5" tt="uppercase" ls={1} mb={2}>{cat.label}</Text>

                    {visibleTasks.map((task) => (
                      <Box
                        key={`${task.type}-${task.id}`}
                        p={10}
                        style={{
                          borderRadius: "16px",
                          backgroundColor: "#f8fafc",
                          border: "1px solid #f1f5f9",
                          transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                          cursor: "pointer",
                          opacity: 0.95
                        }}
                        onClick={() => handleTaskClick(task)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "translateX(4px)";
                          e.currentTarget.style.borderColor = "#10b981";
                          e.currentTarget.style.backgroundColor = "white";
                          e.currentTarget.style.boxShadow = "0 8px 20px rgba(0,0,0,0.04)";
                          e.currentTarget.style.opacity = "1";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "none";
                          e.currentTarget.style.borderColor = "#f1f5f9";
                          e.currentTarget.style.backgroundColor = "#f8fafc";
                          e.currentTarget.style.boxShadow = "none";
                          e.currentTarget.style.opacity = "0.95";
                        }}
                      >
                        <Group justify="space-between" wrap="nowrap" gap="xs">
                          <Group gap={10} wrap="nowrap" style={{ flex: 1 }}>
                            <ThemeIcon size={32} radius="10px" variant="light" color={cat.color} style={{ background: `var(--mantine-color-${cat.color}-1)` }}>
                              {getIcon(task.type)}
                            </ThemeIcon>
                            <Stack gap={0} style={{ overflow: "hidden" }}>
                              <Text fw={900} size="xs" lh={1.2} c="dark.9" truncate style={{ letterSpacing: "-0.2px" }}>{task.title}</Text>
                              <Group gap={4} mt={2}>
                                <Text size="10px" fw={900} c="gray.5" style={{ letterSpacing: "-0.1px" }}>W{task.week}</Text>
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
                            style={{ boxShadow: "0 4px 10px rgba(16, 185, 129, 0.2)" }}
                          >
                            <IconCheck size={14} stroke={3.5} />
                          </ActionIcon>
                        </Group>
                      </Box>
                    ))}
                    {hasMore && (
                      <Button
                        variant="subtle"
                        color="gray"
                        size="compact-xs"
                        h={24}
                        radius="xl"
                        onClick={() => toggleExpand(catId)}
                        style={{ alignSelf: 'center' }}
                      >
                        <Text size="10px" fw={900} c="gray.5">{isExpanded ? "Sembunyikan" : `+${tasks.length - 1} lainnya`}</Text>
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
        withCloseButton={false}
        centered
        radius={28}
        size="md"
        padding={0}
        overlayProps={{ backgroundOpacity: 0.55, blur: 12 }}
        styles={{
          content: {
            background: "rgba(255, 255, 255, 0.98)",
            boxShadow: "0 30px 60px -12px rgba(0, 0, 0, 0.25)",
            border: "1px solid rgba(255, 255, 255, 0.8)",
            overflow: "hidden"
          }
        }}
      >
        {kalenderModal && (
          <Box>
            {/* Modal Header with Balanced Premium Gradient */}
            <Box 
              p="xl" 
              style={{ 
                background: "linear-gradient(135deg, #059669 0%, #1d4ed8 100%)", 
                position: "relative",
                paddingBottom: 40
              }}
            >
              {/* Decorative shapes */}
              <Box style={{ position: "absolute", top: -20, right: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255, 255, 255, 0.15)", filter: "blur(20px)" }} />
              
              <Group justify="space-between" align="center" style={{ position: "relative", zIndex: 1 }}>
                <Group gap="md" align="center">
                  <ThemeIcon variant="white" color="teal" radius="md" size="lg">
                    <IconCalendar size={20} />
                  </ThemeIcon>
                  <Title order={3} c="white" fw={900} style={{ letterSpacing: "-0.8px" }}>
                    Agenda {kalenderModal.date} {currentMonthName} {currentYear}
                  </Title>
                </Group>
                <ActionIcon 
                  variant="white" 
                  color="gray.2" 
                  radius="xl" 
                  size="lg" 
                  onClick={() => setKalenderModal(null)}
                  style={{ background: "rgba(255, 255, 255, 0.2)", border: "none" }}
                >
                  <IconX size={18} color="white" />
                </ActionIcon>
              </Group>
            </Box>

            {/* Modal Body */}
            <Box 
              p="xl" 
              style={{ 
                marginTop: -25, 
                backgroundColor: "white", 
                borderRadius: "32px 32px 0 0",
                position: "relative",
                zIndex: 2,
                minHeight: 200
              }}
            >
              <Stack gap="md">
                {kalenderModal.events.length > 0 ? (
                  kalenderModal.events.map((event, idx) => {
                    const isQuiz = event.type === 'quiz';
                    const isCode = event.type === 'code';
                    const mainColor = isQuiz ? 'blue' : isCode ? 'teal' : 'orange';
                    const Icon = isQuiz ? IconQuestionMark : isCode ? IconCode : IconBook2;

                    return (
                      <Paper
                        key={idx}
                        p="md"
                        radius="20px"
                        withBorder
                        style={{
                          backgroundColor: "#f8fafc",
                          borderColor: "#f1f5f9",
                          transition: "all 0.2s ease",
                          cursor: "pointer"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "white";
                          e.currentTarget.style.borderColor = `var(--mantine-color-${mainColor}-3)`;
                          e.currentTarget.style.boxShadow = "0 10px 20px rgba(0,0,0,0.04)";
                          e.currentTarget.style.transform = "translateY(-2px)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "#f8fafc";
                          e.currentTarget.style.borderColor = "#f1f5f9";
                          e.currentTarget.style.boxShadow = "none";
                          e.currentTarget.style.transform = "none";
                        }}
                        onClick={() => {
                          setKalenderModal(null);
                          handleTaskAction(event);
                        }}
                      >
                        <Group wrap="nowrap" gap="md">
                          <ThemeIcon size={40} radius="12px" variant="light" color={mainColor} style={{ background: `var(--mantine-color-${mainColor}-1)` }}>
                            <Icon size={20} stroke={2.5} />
                          </ThemeIcon>
                          
                          <Stack gap={2} style={{ flex: 1 }}>
                            <Group justify="space-between" wrap="nowrap">
                              <Badge 
                                size="xs" 
                                variant="outline" 
                                color={mainColor} 
                                fw={900} 
                                style={{ borderStyle: 'dashed' }}
                              >
                                {isQuiz ? 'KUIS' : isCode ? 'CODING' : 'MATERI'} WEEK {event.week || '-'}
                              </Badge>
                              {event.isDone && (
                                <Badge size="xs" variant="filled" color="teal" radius="sm">SELESAI</Badge>
                              )}
                            </Group>
                            
                            <Text fw={900} size="md" c="dark.9" lh={1.2} mt={2}>{event.label}</Text>
                            
                            {event.deadlineISO && (
                              <Group gap={4} mt={4}>
                                <Text size="11px" fw={700} c="red.6" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <IconBolt size={12} fill="currentColor" />
                                  Deadline: {dayjs(event.deadlineISO).format('D MMM, HH:mm')}
                                </Text>
                              </Group>
                            )}
                          </Stack>
                        </Group>
                      </Paper>
                    );
                  })
                ) : (
                  <Center py="xl">
                    <Stack align="center" gap="xs">
                      <ThemeIcon size={60} radius="xl" variant="light" color="gray">
                        <IconInfoCircle size={30} />
                      </ThemeIcon>
                      <Text c="dimmed" fw={700}>Tidak ada agenda hari ini</Text>
                    </Stack>
                  </Center>
                )}

                <Button 
                  fullWidth 
                  variant="light" 
                  color="teal" 
                  radius="xl" 
                  size="md" 
                  mt="md"
                  fw={900}
                  onClick={() => setKalenderModal(null)}
                  style={{
                    backgroundColor: "rgba(16, 185, 129, 0.1)",
                    color: "#059669"
                  }}
                >
                  Tutup
                </Button>
              </Stack>
            </Box>
          </Box>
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
          const iconType = isQuiz ? <IconQuestionMark size={18} stroke={3} /> : isCode ? <IconCode size={18} stroke={2.5} /> : <IconBook2 size={18} stroke={2.5} />;
          const gradient = isCode ? "linear-gradient(135deg, #10b981 0%, #064e3b 100%)" : isQuiz ? "linear-gradient(135deg, #3b82f6 0%, #1e3a8a 100%)" : "linear-gradient(135deg, #10b981 0%, #2563eb 100%)";
          const mainColor = isCode ? "teal" : isQuiz ? "blue" : "teal";

          const scoreDisplay = isCode
            ? `${detailModal.completedQuestions || 1}/${detailModal.totalQuestions || 1}`
            : (detailModal.score || 0);

          return (
            <Box>
              {/* Header Gradient Area */}
              <Box p="xl" style={{ background: gradient, position: "relative", overflow: "hidden" }}>
                <Box style={{ position: "absolute", top: -20, right: -20, opacity: 0.2 }}>
                  <IconAward size={140} stroke={1.5} color="white" />
                </Box>

                <Stack gap="sm" style={{ position: "relative", zIndex: 2 }}>
                  <Badge
                    variant="white"
                    color={mainColor}
                    size="lg"
                    radius="sm"
                    pl={0}
                    leftSection={
                      <ThemeIcon size="sm" color={mainColor} variant="transparent" style={{ marginLeft: 2 }}>
                        {iconType}
                      </ThemeIcon>
                    }
                  >
                    {isQuiz ? "DETAIL KUIS" : isCode ? "DETAIL TUGAS CODING" : "MATERI"} {detailModal.week ? `WEEK ${detailModal.week}` : ""}
                  </Badge>
                  <Title order={2} c="white" fw={900} style={{ letterSpacing: "-0.5px" }}>
                    {detailModal.title}
                  </Title>
                </Stack>
              </Box>

              {/* Body Area */}
              <Box p="xl" bg="white">
                <Stack gap="xl">
                  {/* Score Area */}
                  {isRead ? (
                    <Center py="xl">
                      <Stack align="center" gap={8}>
                        <Box w={120} h={120} mx="auto" mt={-20}>
                          <Lottie animationData={successAnimation} loop={false} />
                        </Box>
                        <Text fw={900} size="xl" c="blue.6" mt="xs" tt="uppercase" ls={1}>COMPLETED</Text>
                        <Text size="sm" c="gray.6" fw={600}>Materi telah selesai dibaca</Text>
                      </Stack>
                    </Center>
                  ) : (
                    <Paper p="md" radius="xl" style={{ border: `1px solid var(--mantine-color-${mainColor}-2)`, backgroundColor: isCode ? "#f0fdf4" : "#eff6ff" }}>
                      <Stack gap={4} align="center" justify="center">
                        <Text size="11px" fw={900} c={`${mainColor}.7`} tt="uppercase">
                          {isCode ? "SOAL DIKERJAKAN" : "NILAI DIPEROLEH"}
                        </Text>
                        <Text fw={900} size={48} lh={1} c={`${mainColor}.6`}>{scoreDisplay}</Text>
                      </Stack>
                    </Paper>
                  )}

                  {/* Informasi Aktivitas */}
                  {!isRead && (
                    <Box>
                      <Text fw={800} size="sm" mb="md" c="dark.9">Informasi Aktivitas</Text>
                      <Stack gap="xs">
                        {detailModal.class && (
                          <Group justify="space-between">
                            <Text size="sm" c="gray.6">Kelas</Text>
                            <Text size="sm" fw={800} c="dark.9">{detailModal.class}</Text>
                          </Group>
                        )}
                        <Group justify="space-between">
                          <Text size="sm" c="gray.6">Status</Text>
                          <Badge size="sm" variant="light" color="teal">SELESAI</Badge>
                        </Group>
                        <Group justify="space-between">
                          <Text size="sm" c="gray.6">Waktu Dikerjakan</Text>
                          <Text size="sm" fw={800} c="dark.9">{detailModal.submission || '-'}</Text>
                        </Group>
                        {(detailModal.deadlineDate || detailModal.deadlineISO || detailModal.deadline) && (
                          <Group justify="space-between">
                            <Text size="sm" c="gray.6">Deadline {isQuiz ? "Quiz" : "Tugas Coding"}</Text>
                            <Text size="sm" fw={800} c="red.6">{(detailModal.deadlineDate ? `${detailModal.deadlineDate} - ${detailModal.deadlineTime || ''}` : detailModal.deadlineISO ? dayjs(detailModal.deadlineISO).format("D MMM YYYY - HH:mm") : detailModal.deadline).replace(' - ', ', ')}</Text>
                          </Group>
                        )}
                      </Stack>
                    </Box>
                  )}

                  {/* Button */}
                  <Button
                    fullWidth
                    radius="xl"
                    variant="outline"
                    color={mainColor}
                    style={{
                      borderWidth: 2,
                      backgroundColor: isCode || isRead ? "#f0fdf4" : "#eff6ff",
                    }}
                    onClick={() => setDetailModal(null)}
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
            boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
          }
        }}
      >
        {selectedTask && (() => {
          const isQuiz = selectedTask.type === "quiz";
          const isCode = selectedTask.type === "code";
          const isRead = selectedTask.type === "read";

          const iconType = isQuiz ? <IconQuestionMark size={18} stroke={3} /> : isCode ? <IconCode size={18} stroke={2.5} /> : <IconBook2 size={18} stroke={2.5} />;
          const gradient = isCode ? "linear-gradient(135deg, #10b981 0%, #064e3b 100%)" : isQuiz ? "linear-gradient(135deg, #3b82f6 0%, #1e3a8a 100%)" : "linear-gradient(135deg, #10b981 0%, #2563eb 100%)";
          const mainColor = isCode ? "teal" : isQuiz ? "blue" : "teal";
          const isDone = !!selectedTask.submission || selectedTask.status === "Selesai" || selectedTask.progressStatus === "completed" || selectedTask.score !== undefined;

          return (
            <Box>
              {/* Header Gradient Area */}
              <Box p="xl" style={{ background: gradient, position: "relative", overflow: "hidden" }}>
                <Box style={{ position: "absolute", top: -20, right: -20, opacity: 0.2 }}>
                  <IconAward size={140} stroke={1.5} color="white" />
                </Box>

                <Stack gap="sm" style={{ position: "relative", zIndex: 2 }}>
                  <Badge
                    variant="white"
                    color={mainColor}
                    size="lg"
                    radius="sm"
                    pl={0}
                    leftSection={
                      <ThemeIcon size="sm" color={mainColor} variant="transparent" style={{ marginLeft: 2 }}>
                        {iconType}
                      </ThemeIcon>
                    }
                  >
                    {isQuiz ? "DETAIL KUIS" : isCode ? "DETAIL TUGAS CODING" : "MATERI"} {selectedTask.week ? `WEEK ${selectedTask.week}` : ""}
                  </Badge>
                  <Title order={2} c="white" fw={900} style={{ letterSpacing: "-0.5px" }}>
                    {selectedTask.title}
                  </Title>
                </Stack>
              </Box>

              {/* Body Area */}
              <Box p="xl" bg="white">
                <Stack gap="xl">
                  {/* Status Box with Progress */}
                  <Center py="lg">
                    {isCode && selectedTask.completedQuestions > 0 ? (
                      <Stack align="center" gap={8}>
                        <RingProgress
                          size={120}
                          thickness={12}
                          roundCaps
                          label={
                            <Center>
                              <Text fw={900} size="xl" c="teal.6">
                                {Math.round((selectedTask.completedQuestions / (selectedTask.totalQuestions || 1)) * 100)}%
                              </Text>
                            </Center>
                          }
                          sections={[
                            { value: (selectedTask.completedQuestions / (selectedTask.totalQuestions || 1)) * 100, color: 'teal.5' },
                          ]}
                        />
                        <Stack gap={0} align="center">
                          <Text fw={900} c="teal.7" size="md">Dalam Proses</Text>
                          <Text size="xs" fw={700} c="gray.5" tt="uppercase">SOAL DIKERJAKAN: {selectedTask.completedQuestions}/{selectedTask.totalQuestions}</Text>
                        </Stack>
                      </Stack>
                    ) : (
                      <Stack align="center" gap={4}>
                        <ThemeIcon size={64} radius="50%" color="gray.1" variant="filled">
                          <IconCalendar size={32} color="#94a3b8" />
                        </ThemeIcon>
                        <Text fw={900} c="gray.5" mt="xs" tt="uppercase" ls={0.5}>Belum Dikerjakan</Text>
                        {isCode && selectedTask.totalQuestions && (
                          <Text size="xs" fw={700} c="gray.4">{selectedTask.totalQuestions} Soal Tersedia</Text>
                        )}
                      </Stack>
                    )}
                  </Center>

                  {/* Informasi Aktivitas */}
                  <Box>
                    <Text fw={800} size="sm" mb="md" c="dark.9">Informasi Aktivitas</Text>
                    <Stack gap="xs">
                      {selectedTask.class && (
                        <Group justify="space-between">
                          <Text size="sm" c="gray.6">Kelas</Text>
                          <Text size="sm" fw={800} c="dark.9">{selectedTask.class}</Text>
                        </Group>
                      )}
                      <Group justify="space-between">
                        <Text size="sm" c="gray.6">Status</Text>
                        <Badge size="sm" variant="light" color={isCode && selectedTask.completedQuestions > 0 ? "blue" : "red"}>
                          {isCode && selectedTask.completedQuestions > 0 ? "DALAM PROSES" : "BELUM SELESAI"}
                        </Badge>
                      </Group>
                      {(selectedTask.deadlineDate || selectedTask.deadlineISO || selectedTask.deadline) && (
                        <Group justify="space-between">
                          <Text size="sm" c="gray.6">Deadline {isQuiz ? "Quiz" : "Tugas Coding"}</Text>
                          <Text size="sm" fw={800} c="red.6">{(selectedTask.deadlineDate ? `${selectedTask.deadlineDate} - ${selectedTask.deadlineTime || ''}` : selectedTask.deadlineISO ? dayjs(selectedTask.deadlineISO).format("D MMM YYYY - HH:mm") : selectedTask.deadline).replace(' - ', ', ')}</Text>
                        </Group>
                      )}
                    </Stack>
                  </Box>

                  {/* Button */}
                  <Button
                    fullWidth
                    radius="xl"
                    variant="filled"
                    color={mainColor}
                    size="md"
                    fw={900}
                    onClick={() => {
                      setTaskDetailModal(false);
                      startWorking(selectedTask);
                    }}
                    style={{
                      boxShadow: `0 8px 20px var(--mantine-color-${mainColor}-2)`
                    }}
                  >
                    Mulai Kerjakan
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
