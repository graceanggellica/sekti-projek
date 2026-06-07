// src/app/auth/dashboard/course/page.jsx

"use client";
import { Card, TextInput, RingProgress, Stack, Text, Title, Group, Button, Container, SimpleGrid, Box, Badge, LoadingOverlay, SegmentedControl, Center, ActionIcon } from "@mantine/core";
import { IconSearch, IconBook, IconLayoutGrid, IconList, IconFilter, IconBookmark, IconPlayerPlay, IconRefresh, IconCpu, IconComponents, IconShieldLock, IconHierarchy2, IconSitemap, IconStack, IconBrowser } from "@tabler/icons-react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { useUser } from "@/hooks/useUser";
import { title } from "node:process";

// Helper dan konstanta tidak berubah
const slugify = (str) =>
  String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const getAccuracyColor = (val) => {
  if (val >= 75) return "teal";
  return "teal"; // User requested green for both above and below 75
};

const getCompletionColor = (val) => {
  if (val <= 25) return "yellow";
  if (val <= 50) return "orange";
  return "teal";
};

export default function CoursePage() {
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  const [weeks, setWeeks] = useState([]);
  const [weekProgressMap, setWeekProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("grid");

  // --- PELACAKAN xAPI: Impor semua fungsi yang dibutuhkan ---
  const { trackInteraction, trackPageView, isReady } = useXapiTracking();

  // --- PELACAKAN xAPI: Siapkan konteks halaman ---


  // --- PELACAKAN xAPI: Lacak saat halaman ini dilihat ---
  useEffect(() => {
    if (isReady) {
      trackPageView("Course Topics", currentPageUrl);
    }
  }, [isReady, currentPageUrl]);

  const handleInteraction = (elementId, elementName) => {
    if (isReady) {
      trackInteraction(elementId, elementName, currentPageUrl);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const hydrateOverview = (overviewData) => {
      const weeksData = Array.isArray(overviewData?.weeks?.weeks) ? overviewData.weeks.weeks : [];
      if (!cancelled) setWeeks(weeksData);

      const materialProgress = new Map(
        (Array.isArray(overviewData?.progress?.progress) ? overviewData.progress.progress : []).map((p) => [
          p.material_slug,
          p.completed
            ? 100
            : p.total_slides > 0
              ? Math.round(((Math.min(p.last_slide, p.total_slides - 1) + 1) / p.total_slides) * 100)
              : 0,
        ])
      );
      const videoProgress = new Map((Array.isArray(overviewData?.videoProgress?.progresses) ? overviewData.videoProgress.progresses : []).map((p) => [p.video_id, p.completed ? 100 : 0]));
      const quizProgress = new Map((Array.isArray(overviewData?.quizAttempts?.attempts) ? overviewData.quizAttempts.attempts : []).filter((a) => a.status === "SUBMITTED").map((a) => [a.quiz_id, 100]));
      const feedbackProgress = new Map((Array.isArray(overviewData?.feedbacks?.feedbacks) ? overviewData.feedbacks.feedbacks : []).map((f) => [String(f.week_id), 100]));
      const codingTaskProgress = overviewData?.codingTasks?.progress || {};

      const weekProgressEntries = weeksData.map((week) => {
        const components = [];
        if (week.material?.slug) components.push(materialProgress.get(week.material.slug) || 0);
        if (week.video?.id) components.push(videoProgress.get(week.video.id) || 0);
        if (week.quiz?.id) components.push(quizProgress.get(week.quiz.id) || 0);
        if (codingTaskProgress.hasOwnProperty(week.id)) components.push(codingTaskProgress[week.id] || 0);
        if (week.feedbacks?.length > 0) {
          components.push(feedbackProgress.get(String(week.id)) || 0);
        }

        // Calculate accuracy (based on quiz score for now)
        let accuracy = 0;
        if (week.quiz?.id) {
          const attempt = (Array.isArray(overviewData?.quizAttempts?.attempts) ? overviewData.quizAttempts.attempts : []).find(a => a.quiz_id === week.quiz.id && a.status === "SUBMITTED");
          accuracy = attempt?.score || 0;
        }

        if (components.length === 0) return [String(week.id), { pct: 0, accuracy }];

        const total = components.reduce((sum, value) => sum + value, 0);
        const pct = Math.round(total / components.length);
        return [String(week.id), { pct, accuracy }];
      });

      if (!cancelled) setWeekProgressMap(Object.fromEntries(weekProgressEntries));
    };

    async function loadAllData() {
      setLoading(true);
      const CACHE_KEY = "dashboard:overview-cache";
      const now = Date.now();
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached?.timestamp && cached.payload && now - cached.timestamp < 60 * 1000) {
            hydrateOverview(cached.payload);
            if (!cancelled) setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Dashboard overview cache read failed", err);
      }

      try {
        const overviewRes = await fetch("/api/dashboard/overview", { cache: "no-store" });
        if (!overviewRes.ok) {
          const errorPayload = await overviewRes.json().catch(() => ({}));
          throw new Error(errorPayload?.error || "Gagal memuat overview dashboard");
        }
        const overviewData = await overviewRes.json();
        if (cancelled) return;
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), payload: overviewData }));
        } catch (err) {
          console.warn("Dashboard overview cache write failed", err);
        }
        hydrateOverview(overviewData);
      } catch (error) {
        console.error("Failed to load course data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAllData();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Container size="xl" py="md" pt={0}>
      <Box pos="relative" mih="70vh">
        <LoadingOverlay visible={loading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
        {!loading && (
          <>
            {/* Header: Semua Materi */}
            <Title order={2}>Semua Materi</Title>
            <Text c="dimmed" size="sm" mb="xl">
              Kelola dan lanjutkan pembelajaran kamu
            </Text>

            {/* Top Bar Row */}
            <Group justify="space-between" mb="xl" wrap="wrap">
              <Group gap="sm" style={{ flex: 1, minWidth: 300 }}>
                <Button
                  variant="default"
                  radius="xl"
                  leftSection={<IconLayoutGrid size={16} />}
                  style={{ fontWeight: 600, color: '#495057' }}
                >
                  {weeks.length > 0 ? weeks.length : 6} MODULE
                </Button>

                <TextInput
                  placeholder="Cari materi atau module..."
                  value={search}
                  onChange={(e) => setSearch(e.currentTarget.value)}
                  leftSection={<IconSearch size={16} color="#adb5bd" />}
                  radius="xl"
                  style={{ flex: 1, maxWidth: 350 }}
                  styles={{
                    input: {
                      backgroundColor: '#f8f9fa',
                      border: '1px solid #f1f3f5',
                      '&:focus': { borderColor: '#e9ecef' }
                    },
                  }}
                />
              </Group>

              <Group gap="sm">
                <Button
                  radius="xl"
                  size="xs"
                  variant={viewMode === "grid" ? "filled" : "subtle"}
                  leftSection={<IconLayoutGrid size={15} />}
                  onClick={() => setViewMode("grid")}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = viewMode === "grid" 
                      ? '0 8px 20px rgba(12, 166, 120, 0.6)' 
                      : '0 8px 16px rgba(0,0,0,0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = viewMode === "grid" ? 'translateY(-1px)' : 'none';
                    e.currentTarget.style.boxShadow = viewMode === "grid" ? '0 4px 14px rgba(12, 166, 120, 0.4)' : 'none';
                  }}
                  style={{
                    fontWeight: 700,
                    background: viewMode === "grid" ? "linear-gradient(135deg, #20c997, #0ca678)" : "#f1f3f5",
                    color: viewMode === "grid" ? "#fff" : "#868e96",
                    boxShadow: viewMode === "grid" ? "0 4px 14px rgba(12, 166, 120, 0.4)" : "none",
                    transform: viewMode === "grid" ? "translateY(-1px)" : "none",
                    transition: "all 0.25s ease",
                    border: "none",
                  }}
                >
                  Grid
                </Button>
                <Button
                  radius="xl"
                  size="xs"
                  variant={viewMode === "list" ? "filled" : "subtle"}
                  leftSection={<IconList size={15} />}
                  onClick={() => setViewMode("list")}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = viewMode === "list" 
                      ? '0 8px 20px rgba(34, 139, 230, 0.6)' 
                      : '0 8px 16px rgba(0,0,0,0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = viewMode === "list" ? 'translateY(-1px)' : 'none';
                    e.currentTarget.style.boxShadow = viewMode === "list" ? '0 4px 14px rgba(34, 139, 230, 0.4)' : 'none';
                  }}
                  style={{
                    fontWeight: 700,
                    background: viewMode === "list" ? "linear-gradient(135deg, #339af0, #228be6)" : "#f1f3f5",
                    color: viewMode === "list" ? "#fff" : "#868e96",
                    boxShadow: viewMode === "list" ? "0 4px 14px rgba(34, 139, 230, 0.4)" : "none",
                    transform: viewMode === "list" ? "translateY(-1px)" : "none",
                    transition: "all 0.25s ease",
                    border: "none",
                  }}
                >
                  List
                </Button>
              </Group>
            </Group>

            {/* Course grid */}
            <WeeksGrid
              weeks={weeks}
              weekProgressMap={weekProgressMap}
              onTrackInteraction={handleInteraction}
              search={search}
              viewMode={viewMode}
            />
          </>
        )}
      </Box>
    </Container>
  );
}

const renderBanner = (week, viewMode) => {
  const imageUrl = week.material?.coverImage || null;

  // Unique pastel gradient per week order as fallback
  const gradients = [
    "linear-gradient(135deg, #e0f2fe 0%, #dbeafe 100%)",   // blue
    "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)",   // green/teal
    "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)",   // amber
    "linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)",   // violet
    "linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)",   // pink
    "linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)",   // indigo
    "linear-gradient(135deg, #ccfbf1 0%, #99f6e4 100%)",   // teal
  ];
  const fallbackGradient = gradients[(week.order ?? 1) % gradients.length];

  const containerStyle = viewMode === "grid" ? {
    height: 140,
    width: "100%",
    position: "relative",
    overflow: "hidden",
    borderBottom: "1px solid #f1f3f5",
    background: fallbackGradient,
  } : {
    width: 160,
    height: "100%",
    alignSelf: "stretch",
    position: "relative",
    overflow: "hidden",
    borderRight: "1px solid #f1f3f5",
    flexShrink: 0,
    background: fallbackGradient,
  };

  return (
    <div style={containerStyle}>
      {imageUrl ? (
        <img
          className="course-card-image"
          src={imageUrl}
          alt={week.title}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transition: "transform 0.3s ease",
          }}
          onError={(e) => {
            // On error, hide img and let the gradient background show
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : null}
    </div>
  );
};

function WeeksGrid({ weeks, weekProgressMap, onTrackInteraction, search = "", viewMode = "grid" }) {
  const dummyWeeks = [
    { id: 1, title: "Introduction to OOP", order: 1 },
    { id: 2, title: "Class and Object", order: 2 },
    { id: 3, title: "Encapsulation", order: 3 },
    { id: 4, title: "Class Diagram", order: 4 },
    { id: 5, title: "Inheritance", order: 5 },
    { id: 6, title: "Abstract Class and Interface", order: 6 },
    { id: 7, title: "GUI Programming", order: 7 },
  ];

  const allWeeks = Array.isArray(weeks) && weeks.length > 0 ? weeks : dummyWeeks;
  const safeWeeks = search.trim()
    ? allWeeks.filter((w) =>
      w.title.toLowerCase().includes(search.toLowerCase())
    )
    : allWeeks;

  // Helper untuk mendapatkan tema warna unik per kartu
  const getWeekTheme = (order) => {
    return {
      color: "blue",
      badgeColor: "teal", // Green for the WEEK badge
      badgeBg: "#e7f5ff",
      text: "#228be6",
      bgGradient: "linear-gradient(135deg, #edf2fa 0%, #ffffff 100%)"
    };
  };

  const Wrapper = viewMode === "grid" ? SimpleGrid : Stack;
  const wrapperProps = viewMode === "grid" ? { cols: { base: 1, sm: 2, lg: 3, xl: 4 }, spacing: "lg", style: { alignItems: 'start' } } : { gap: "lg" };

  return (
    <Wrapper {...wrapperProps}>
      {safeWeeks.map((week) => {
        const cardKey = week.slug || String(week.id);
        const badgeLabel = week.order ? `WEEK ${week.order}` : "WEEK";
        const theme = getWeekTheme(week.order || 1);

        const progressInfo = weekProgressMap[String(week.id)] || { pct: 0, accuracy: 0 };
        const pct = progressInfo.pct ?? 0;
        const accuracy = progressInfo.accuracy ?? 0;
        const linkTarget = `/auth/dashboard/course/week/${week.slug || week.id}`;

        let buttonLabel = "Mulai Materi";
        let ButtonIcon = IconPlayerPlay;
        if (pct >= 100) {
          buttonLabel = "Review Materi";
          ButtonIcon = IconRefresh;
        } else if (pct > 0) {
          buttonLabel = "Lanjutkan Materi Terakhir";
          ButtonIcon = IconBook;
        }

        return (
          <Card
            key={cardKey}
            radius="xl"
            shadow="sm"
            withBorder
            padding={0}
            style={viewMode === "grid" ? {
              transition: 'transform 0.2s ease, box-shadow 0.2s ease, outline 0.15s ease',
              borderColor: '#f1f3f5',
              outline: '2px solid transparent',
              outlineOffset: '-2px',
            } : {
              transition: 'transform 0.2s ease, box-shadow 0.2s ease, outline 0.15s ease',
              borderColor: '#f1f3f5',
              outline: '2px solid transparent',
              outlineOffset: '-2px',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 0
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 12px 28px rgba(32, 201, 151, 0.15)';
              e.currentTarget.style.outline = '2px solid #20c997';
              const img = e.currentTarget.querySelector('.course-card-image');
              if (img) img.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.03)';
              e.currentTarget.style.outline = '2px solid transparent';
              const img = e.currentTarget.querySelector('.course-card-image');
              if (img) img.style.transform = 'scale(1)';
            }}
          >
            {renderBanner(week, viewMode)}

            {/* TEXT CONTENT - flex:1 absorbs extra height so rings+button stay pinned below */}
            <div style={{
              padding: viewMode === "grid" ? "10px 14px 0 14px" : "0 24px",
              flex: 1,
              minWidth: 0,
            }}>
              <Title order={6} style={{ color: '#212529', fontWeight: 800, fontSize: 13 }}>
                {week.title}
              </Title>
              <Text size="xs" c="dimmed" mt={2} mb={6} style={{ lineHeight: 1.35, fontSize: 11 }}>
                Materi minggu ini membahas tentang {week.title}
              </Text>
              <Badge
                color={theme.badgeColor}
                variant="light"
                size="sm"
                radius="sm"
                style={{ fontWeight: 700 }}
              >
                {badgeLabel}
              </Badge>
            </div>

            {/* RING PROGRESS ROW */}
            <div style={{
              display: 'flex',
              justifyContent: viewMode === "grid" ? 'space-between' : 'flex-end',
              alignItems: 'center',
              padding: viewMode === "grid" ? "6px 14px" : "0 24px 0 0",
              width: viewMode === "list" ? 450 : undefined,
              flexShrink: 0,
              gap: viewMode === "list" ? 24 : 0,
            }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: viewMode === "list" ? 90 : undefined }}>
                <RingProgress
                  size={46}
                  thickness={4}
                  roundCaps
                  sections={[{ value: accuracy, color: getAccuracyColor(accuracy) }]}
                  label={
                    <Text size={10} ta="center" fw={800} c="#212529">
                      {accuracy}%
                    </Text>
                  }
                  styles={{ root: { margin: 0 } }}
                />
                <span style={{ fontSize: 10, fontWeight: 950, color: '#868e96', marginTop: 8 }}>Accuracy</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: viewMode === "list" ? 110 : undefined }}>
                <RingProgress
                  size={46}
                  thickness={4}
                  roundCaps
                  sections={[{ value: pct, color: getCompletionColor(pct) }]}
                  label={
                    <Text size={10} ta="center" fw={800} c="#212529">
                      {pct}%
                    </Text>
                  }
                  styles={{ root: { margin: 0 } }}
                />
                <span style={{ fontSize: 10, fontWeight: 950, color: '#868e96', marginTop: 8 }}>Completion Rate</span>
              </div>

              {viewMode === "list" && (
                <Box style={{ width: 240, display: 'flex', justifyContent: 'flex-end' }}>
                  <Button
                    variant="light"
                    color={theme.color}
                    radius="md"
                    component={Link}
                    href={linkTarget}
                    onClick={() => {
                      const elementId = `course-page#week-card-button-${cardKey}`;
                      const elementName = `${buttonLabel}: ${week.title || cardKey}`;
                      onTrackInteraction(elementId, elementName);
                    }}
                    leftSection={<ButtonIcon size={18} stroke={2.5} />}
                    style={{ fontWeight: 950, fontSize: 13, width: 230 }}
                  >
                    {buttonLabel}
                  </Button>
                </Box>
              )}
            </div>

            {/* ACTION BUTTON */}
            {viewMode === "grid" && (
              <div style={{ padding: "6px 14px 14px 14px" }}>
                <Button
                  variant="light"
                  color={theme.color}
                  radius="md"
                  fullWidth
                  component={Link}
                  href={linkTarget}
                  onClick={() => {
                    const elementId = `course-page#week-card-button-${cardKey}`;
                    const elementName = `${buttonLabel}: ${week.title || cardKey}`;
                    onTrackInteraction(elementId, elementName);
                  }}
                  leftSection={<ButtonIcon size={16} stroke={2.5} />}
                  style={{ fontWeight: 700, fontSize: 13 }}
                >
                  {buttonLabel}
                </Button>
              </div>
            )}
          </Card>
        );
      })}
    </Wrapper>
  );
}