// src/app/auth/dosen-dashboard/course/week/[weekId]/kelola/page.jsx (atau nama file kamu)
"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Badge, Button, Container, Group, Paper, Skeleton, Stack, Text, ThemeIcon, Title, Box, SimpleGrid } from "@mantine/core";
import { IconArrowLeft, IconBook2, IconCalendarWeek, IconChecklist, IconExternalLink, IconInfoCircle, IconMessage2, IconVideo, IconChevronRight, IconCode, IconCalendarDue } from "@tabler/icons-react";

/* ---------- helpers ---------- */
function normalize(value) {
  if (value == null) return null;
  const str = String(value).trim();
  return str.length ? str.toLowerCase() : null;
}

// Helper untuk format tanggal/waktu
const formatDateTime = (isoString) => {
  if (!isoString) return "N/A";
  return new Date(isoString).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/* ---------- shared card (responsif) ---------- */
function ResourceCard({ icon: Icon, label, description, data, primaryAction, emptyAction }) {
  const hasData = Boolean(data);

  return (
    <Paper
      withBorder
      radius="lg"
      p={{ base: "md", md: "lg" }}
      style={{ transition: "transform .15s ease, box-shadow .15s ease" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "var(--mantine-shadow-md)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "";
        e.currentTarget.style.boxShadow = "";
      }}
    >
      {/* aksen gradien tipis */}
      <Box
        h={6}
        mb="md"
        style={{
          background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))",
        }}
      />

      <Group align="flex-start" justify="space-between" mb="md" wrap="wrap" gap="sm">
        <Group align="flex-start" gap="sm" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
          <ThemeIcon variant="light" radius="md" size="lg">
            <Icon size={18} />
          </ThemeIcon>
          <Stack gap={4} style={{ minWidth: 0 }}>
            <Text fw={600} style={{ lineHeight: 1.2 }}>
              {label}
            </Text>
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          </Stack>
        </Group>

        {hasData && primaryAction ? (
          <Button
            component={primaryAction.external ? "a" : Link}
            href={primaryAction.href}
            target={primaryAction.external ? "_blank" : undefined}
            rel={primaryAction.external ? "noopener noreferrer" : undefined}
            variant="light"
            size="xs"
            radius="xl"
            rightSection={<IconExternalLink size={14} />}
          >
            {primaryAction.label}
          </Button>
        ) : null}
      </Group>

      {hasData ? (
        <Stack gap="xs">
          {data.title ? <Text fw={500}>{data.title}</Text> : null}
          {data.description ? (
            <Text size="sm" c="dimmed" style={{ wordBreak: "break-word" }}>
              {data.description}
            </Text>
          ) : null}
          {data.extra ? (
            <Text size="xs" c="dimmed">
              {data.extra}
            </Text>
          ) : null}

          {/* schedules (opsional) */}
          {Array.isArray(data.schedules)
            ? data.schedules.map((schedule, idx) => (
              <Box key={idx} style={{ fontSize: 12, color: "#6B7280" }}>
                <Badge color="gray" variant="light" size="xs" mr={4}>
                  {schedule.className}
                </Badge>
                Buka: {formatDateTime(schedule.start_time)} | Tutup: {formatDateTime(schedule.deadline)}
              </Box>
            ))
            : null}
        </Stack>
      ) : (
        <Stack gap="sm">
          <Alert icon={<IconInfoCircle size={16} />} color="gray" variant="light">
            Belum ada data {label.toLowerCase()} yang terhubung dengan week ini.
          </Alert>
          {emptyAction ? (
            <Button
              component={emptyAction.external ? "a" : Link}
              href={emptyAction.href}
              target={emptyAction.external ? "_blank" : undefined}
              rel={emptyAction.external ? "noopener noreferrer" : undefined}
              variant="light"
              size="xs"
              radius="xl"
              rightSection={<IconChevronRight size={14} />}
            >
              {emptyAction.label}
            </Button>
          ) : null}
        </Stack>
      )}
    </Paper>
  );
}

/* ---------- page ---------- */
export default function KelolaWeekPage({ params }) {
  const { weekId: rawWeekParam } = use(params); // tetap sama
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [week, setWeek] = useState(null);

  const weekKey = useMemo(() => {
    if (Array.isArray(rawWeekParam)) return decodeURIComponent(rawWeekParam[0]);
    return decodeURIComponent(rawWeekParam ?? "");
  }, [rawWeekParam]);

  useEffect(() => {
    async function fetchWeekDetail() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch("/api/weeks", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat data week");

        const payload = await res.json();
        const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];

        const normalizedKey = normalize(weekKey);
        const matchedWeek = weeks.find((item) => {
          const slug = normalize(item?.slug);
          const id = normalize(item?.id);
          const order = normalize(item?.order);
          return [slug, id, order].some((candidate) => candidate && candidate === normalizedKey);
        });

        if (!matchedWeek) throw new Error("Week tidak ditemukan");
        setWeek(matchedWeek);
      } catch (err) {
        setError(err?.message || "Terjadi kesalahan saat memuat week");
        setWeek(null);
      } finally {
        setLoading(false);
      }
    }

    if (weekKey) fetchWeekDetail();
    else {
      setError("Parameter week tidak valid");
      setLoading(false);
    }
  }, [weekKey]);

  // Coding Task & Quiz Schedules
  const codingTask = week?.codingTask ?? null;
  const quizSchedules = Array.isArray(week?.quiz?.schedules) ? week.quiz.schedules : [];

  const badgeLabel = week?.order ?? week?.id ?? weekKey;
  const createdAt = week?.created_at ? new Date(week.created_at) : null;
  const updatedAt = week?.updated_at ? new Date(week.updated_at) : null;

  const feedbackLinks = useMemo(() => (Array.isArray(week?.feedbackLinks) ? week.feedbackLinks : []), [week?.feedbackLinks]);
  const activeFeedbackCount = useMemo(() => feedbackLinks.filter((link) => link.is_active).length, [feedbackLinks]);
  const inactiveFeedbackCount = useMemo(() => Math.max(feedbackLinks.length - activeFeedbackCount, 0), [feedbackLinks.length, activeFeedbackCount]);

  return (
    <Box w="100%" mih="100vh">
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        {/* Back button + spacing */}
        <Group justify="space-between" align="center" mb="lg" wrap="wrap">
          <Button component={Link} href="/auth/dosen-dashboard/course" variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />}>
            Kembali ke daftar week
          </Button>
        </Group>

        {/* Loading / Error / Content */}
        {loading ? (
          <Stack gap="lg">
            <Skeleton height={32} width="60%" radius="md" />
            <Skeleton height={18} width="80%" radius="md" />
            <Skeleton height={18} width="75%" radius="md" />
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              <Skeleton height={220} radius="lg" />
              <Skeleton height={220} radius="lg" />
            </SimpleGrid>
          </Stack>
        ) : error ? (
          <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
            {error}
          </Alert>
        ) : week ? (
          <Stack gap="xl">
            {/* header card (full width) */}
            <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
              <Box
                h={6}
                mb="md"
                style={{
                  background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))",
                }}
              />
              <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
                <Stack gap={6} style={{ minWidth: 0, flex: 1 }}>
                  <Group gap="sm" wrap="nowrap">
                    <ThemeIcon variant="light" radius="xl" size="lg">
                      <IconCalendarWeek size={18} />
                    </ThemeIcon>
                    <Title order={3} fw={800} lh={1.2} style={{ wordBreak: "break-word" }}>
                      {week.title || `Week ${badgeLabel}`}
                    </Title>
                    <Badge color="teal" variant="light">
                      Week {badgeLabel}
                    </Badge>
                  </Group>
                  <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-wrap" }}>
                    {week.description || "Belum ada deskripsi untuk week ini."}
                  </Text>
                </Stack>

                <Stack gap={4} align="flex-end">
                  {createdAt ? (
                    <Badge variant="light" color="gray" size="sm">
                      Dibuat: {createdAt.toLocaleString("id-ID")}
                    </Badge>
                  ) : null}
                  {updatedAt ? (
                    <Badge variant="light" color="gray" size="sm">
                      Diperbarui: {updatedAt.toLocaleString("id-ID")}
                    </Badge>
                  ) : null}
                </Stack>
              </Group>
            </Paper>

            {/* resources: grid responsif 2 kolom di md+ */}
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              <ResourceCard
                icon={IconBook2}
                label="Materi"
                description="Materi utama yang digunakan pada minggu ini."
                data={week.material}
                primaryAction={
                  week.material && week.material.slug
                    ? {
                      label: "Kelola Materi",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/materi/${encodeURIComponent(week.material.slug)}`,
                    }
                    : null
                }
                emptyAction={{ label: "Hubungkan materi", href: "/auth/dosen-dashboard/report" }}
              />

              <ResourceCard
                icon={IconChecklist}
                label="Quiz"
                description="Quiz atau evaluasi yang terkait dengan week ini."
                data={week.quiz}
                primaryAction={
                  week.quiz
                    ? {
                      label: "Kelola Quiz",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/quiz`,
                    }
                    : null
                }
                emptyAction={{ label: "Tambahkan quiz", href: "/auth/dosen-dashboard/quiz" }}
              />

              <ResourceCard
                icon={IconVideo}
                label="Video"
                description="Materi video pendukung untuk minggu ini."
                data={
                  week.video
                    ? {
                      ...week.video,
                      extra: week.video.durationSec ? `Durasi ${Math.round(Number(week.video.durationSec) / 60)} menit` : null,
                    }
                    : null
                }
                primaryAction={
                  week.video && week.video.url
                    ? {
                      label: "Kelola Video",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/video`,
                    }
                    : null
                }
                emptyAction={{ label: "Tambahkan video", href: "/auth/dosen-dashboard/course" }}
              />

              <ResourceCard
                icon={IconCode}
                label="Coding Task"
                description="Tugas praktikum koding yang terkait dengan week ini."
                data={codingTask}
                primaryAction={
                  codingTask
                    ? {
                      label: "Kelola Task",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/coding-task`,
                    }
                    : null
                }
                emptyAction={{
                  label: "Tambahkan task",
                  href: "/auth/dosen-dashboard/course/input",
                }}
              />

              <ResourceCard
                icon={IconMessage2}
                label="Feedback"
                description="Kelola tautan feedback untuk week & kelas."
                data={
                  feedbackLinks.length > 0
                    ? {
                      title: `${feedbackLinks.length} link feedback`,
                      description: `Aktif ${activeFeedbackCount} • Tidak aktif ${inactiveFeedbackCount}`,
                    }
                    : null
                }
                primaryAction={
                  feedbackLinks.length > 0
                    ? {
                      label: "Kelola Feedback",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/feedback`,
                    }
                    : null
                }
                emptyAction={{
                  label: "Tambahkan link feedback",
                  href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/feedback`,
                }}
              />

              <ResourceCard
                icon={IconCalendarDue}
                label="Jadwal Mulai dan Deadline"
                description="Jadwal akses (buka/tutup) untuk quiz di setiap kelas."
                data={
                  quizSchedules.length > 0
                    ? {
                      title: `Tersedia ${quizSchedules.length} jadwal`,
                      description: "Lihat detail waktu buka dan tutup di bawah.",
                      schedules: quizSchedules.map((schedule) => ({
                        className: schedule.className,
                        start_time: schedule.start_time,
                        deadline: schedule.deadline,
                      })),
                    }
                    : null
                }
                primaryAction={
                  week.quiz
                    ? {
                      label: "Kelola Jadwal",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/schedule`,
                    }
                    : null
                }
                emptyAction={
                  week.quiz
                    ? {
                      label: "Tambahkan jadwal",
                      href: `/auth/dosen-dashboard/course/week/${encodeURIComponent(String(week.order ?? week.id ?? weekKey))}/kelola/quiz`,
                    }
                    : null
                }
              />

            </SimpleGrid>
          </Stack>
        ) : null}
      </Container>
    </Box>
  );
}
