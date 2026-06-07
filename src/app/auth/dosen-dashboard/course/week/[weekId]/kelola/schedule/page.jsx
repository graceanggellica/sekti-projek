// src/app/auth/dosen-dashboard/course/week/[weekId]/kelola/schedule/page.jsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Badge, Box, Button, Container, Group, Loader, Modal, Paper, Stack, Table, Text, ThemeIcon, Title, Center, ActionIcon } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { DateTimePicker } from "@mantine/dates";
import { IconArrowLeft, IconCalendarDue, IconInfoCircle, IconPlus, IconCheck, IconTrash, IconEdit } from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";

// Decode helper
const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));

// Format helper
const formatDateTime = (isoString) => {
  if (!isoString) return "N/A";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ISO lokal (tanpa Z) untuk simpan ke backend
const toLocalISOString = (date) => {
  if (!date) return null;
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, -1);
};

// Parse fleksibel (string ISO dengan/ tanpa Z)
const parseDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// ===== Komponen Halaman =====
export default function KelolaQuizSchedulePage() {
  const params = useParams();
  const rawWeekParam = params?.weekId ?? null;
  const weekKey = useMemo(() => decodeParam(rawWeekParam), [rawWeekParam]);

  const [week, setWeek] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal state
  const [editModalOpened, editModalHandlers] = useDisclosure(false);
  const [deleteModalOpened, deleteModalHandlers] = useDisclosure(false);
  const [saving, setSaving] = useState(false);

  // Active schedule: className + startAt & endAt (Date)
  const [activeSchedule, setActiveSchedule] = useState({
    id: null,
    className: "IT",
    startAt: null,
    endAt: null,
  });

  const isEditing = activeSchedule.id != null;
  const isMobile = useMediaQuery("(max-width: 48em)"); // ~768px

  // --- Fetch Data ---
  const loadData = async () => {
    if (!weekKey) {
      setError("Parameter week tidak valid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/weeks", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data week.");

      const payload = await res.json();
      const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];

      const normalizedKey = weekKey.toLowerCase().trim();
      const matchedWeek = weeks.find((item) => [item.slug, String(item.id), String(item.order)].filter(Boolean).some((candidate) => candidate.toLowerCase() === normalizedKey));
      if (!matchedWeek) throw new Error("Week tidak ditemukan.");

      setWeek(matchedWeek);
      setQuiz(matchedWeek.quiz);

      if (matchedWeek.quiz && Array.isArray(matchedWeek.quiz.schedules)) {
        setSchedules(matchedWeek.quiz.schedules.slice().sort((a, b) => new Date(a.start_time) - new Date(b.start_time)));
      } else {
        setSchedules([]);
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat jadwal quiz.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey]);

  // --- Handlers ---
  const handleOpenEdit = (schedule) => {
    const start = parseDate(schedule.start_time);
    const end = parseDate(schedule.deadline);

    setActiveSchedule({
      id: schedule.id,
      className: schedule.className ?? "IT",
      startAt: start,
      endAt: end,
    });
    editModalHandlers.open();
  };

  const handleOpenCreate = () => {
    const now = new Date();
    const in2h = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    setActiveSchedule({
      id: null,
      className: "IT",
      startAt: now,
      endAt: in2h,
    });
    editModalHandlers.open();
  };

  const handleUpdateSchedule = async (e) => {
    e.preventDefault();

    const { className, startAt, endAt } = activeSchedule;
    if (!className || !startAt || !endAt) {
      notifications.show({
        title: "Gagal",
        message: "Kelas, tanggal mulai, dan batas waktu wajib diisi.",
        color: "red"
      });
      return;
    }

    // Pastikan startAt dan endAt adalah objek Date
    const sDate = startAt instanceof Date ? startAt : new Date(startAt);
    const eDate = endAt instanceof Date ? endAt : new Date(endAt);

    if (sDate.getTime() >= eDate.getTime()) {
      notifications.show({
        title: "Gagal",
        message: "Waktu mulai harus lebih awal dari batas waktu (deadline).",
        color: "red"
      });
      return;
    }

    const payload = {
      className,
      start_time: toLocalISOString(sDate),
      deadline: toLocalISOString(eDate),
    };

    setSaving(true);

    try {
      let res;
      if (isEditing) {
        res = await fetch(`/api/schedules/${encodeURIComponent(activeSchedule.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        if (!quiz?.id) throw new Error("Quiz ID tidak ditemukan untuk membuat jadwal baru.");
        res = await fetch("/api/schedules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, quizId: quiz.id }),
        });
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || `Gagal ${isEditing ? "memperbarui" : "membuat"} jadwal.`);
      }

      editModalHandlers.close();
      setSaving(false);
      await loadData();
      notifications.show({
        title: "Berhasil",
        message: `Jadwal berhasil ${isEditing ? "diperbarui" : "ditambahkan"}.`,
        color: "teal",
        icon: <IconCheck size={16} />
      });
    } catch (err) {
      notifications.show({
        title: "Terjadi Kesalahan",
        message: err.message || "Terjadi kesalahan saat menyimpan jadwal.",
        color: "red"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenDelete = (schedule) => {
    setActiveSchedule({
      id: schedule.id,
      className: schedule.className ?? "IT",
      startAt: parseDate(schedule.start_time),
      endAt: parseDate(schedule.deadline),
    });
    deleteModalHandlers.open();
  };

  const handleDeleteSchedule = async () => {
    if (!activeSchedule.id) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(activeSchedule.id)}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal menghapus jadwal.");
      }
      deleteModalHandlers.close();
      setSaving(false);
      await loadData();
      notifications.show({
        title: "Berhasil",
        message: "Jadwal berhasil dihapus.",
        color: "teal",
        icon: <IconCheck size={16} />
      });
    } catch (err) {
      notifications.show({
        title: "Gagal Menghapus",
        message: err.message || "Terjadi kesalahan saat menghapus jadwal.",
        color: "red"
      });
    } finally {
      setSaving(false);
    }
  };

  const backHref = useMemo(() => `/auth/dosen-dashboard/course/week/${encodeURIComponent(weekKey)}/kelola`, [weekKey]);
  const weekTitle = week?.title || `Week ${weekKey}`;

  return (
    <Box w="100%" mih="100vh">
      {/* ===== Modal Edit / Create ===== */}
      <Modal
        opened={editModalOpened}
        onClose={editModalHandlers.close}
        title={<Text fw={700}>{isEditing ? "Edit Jadwal Quiz" : "Tambah Jadwal Baru"}</Text>}
        centered
        size={isMobile ? "100%" : "lg"}
        fullScreen={isMobile}
        styles={{
          content: { padding: isMobile ? 0 : undefined },
          header: { padding: isMobile ? "12px 16px" : undefined },
          body: { padding: isMobile ? 16 : undefined },
        }}
      >
        <form onSubmit={handleUpdateSchedule}>
          <Stack gap="md">

            {/* Kelas */}
            <Group wrap="wrap" gap="sm">
              <Text fw={600} w={100}>
                Kelas
              </Text>
              <Group gap="xs">
                {["IT", "DS"].map((k) => (
                  <Button
                    key={k}
                    size="xs"
                    variant={activeSchedule.className === k ? "filled" : "light"}
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveSchedule((p) => ({ ...p, className: k }));
                    }}
                  >
                    {k}
                  </Button>
                ))}
              </Group>
            </Group>

            {/* Start & Deadline - DateTimePicker */}
            <Group align="flex-start" wrap="wrap" gap="md">
              <DateTimePicker
                key={`start-${activeSchedule.id ?? "new"}`} // force remount saat ganti item
                label="Waktu Mulai"
                placeholder="Pilih tanggal & waktu"
                value={activeSchedule.startAt}
                onChange={(v) => setActiveSchedule((p) => ({ ...p, startAt: v }))}
                valueFormat="DD MMM YYYY HH:mm"
                locale="id"
                firstDayOfWeek={1}
                dropdownType={isMobile ? "modal" : "popover"}
                withSeconds={false}
                clearable
                maw={420}
              />

              <DateTimePicker
                key={`end-${activeSchedule.id ?? "new"}`}
                label="Deadline"
                placeholder="Pilih tanggal & waktu"
                value={activeSchedule.endAt}
                onChange={(v) => setActiveSchedule((p) => ({ ...p, endAt: v }))}
                valueFormat="DD MMM YYYY HH:mm"
                locale="id"
                firstDayOfWeek={1}
                dropdownType={isMobile ? "modal" : "popover"}
                withSeconds={false}
                minDate={activeSchedule.startAt ?? undefined}
                clearable
                maw={420}
              />
            </Group>

            <Group justify="flex-end" mt="md" wrap="wrap">
              <Button variant="default" onClick={editModalHandlers.close} disabled={saving}>
                Batal
              </Button>
              <Button type="submit" loading={saving} leftSection={<IconCheck size={16} />}>
                {isEditing ? "Simpan Perubahan" : "Tambah Jadwal"}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* ===== Modal Delete ===== */}
      <Modal opened={deleteModalOpened} onClose={deleteModalHandlers.close} title={<Text fw={700}>Hapus Jadwal</Text>} centered size="sm">
        <Stack gap="md">
          <Text>
            Hapus jadwal untuk kelas <b>{activeSchedule.className}</b>?
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={deleteModalHandlers.close} disabled={saving}>
              Batal
            </Button>
            <Button color="red" onClick={handleDeleteSchedule} loading={saving} leftSection={<IconTrash size={16} />}>
              Hapus
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* ===== Page Header (full width) ===== */}
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Group justify="space-between" mb="lg" align="center" wrap="wrap">
          <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />}>
            Kembali ke kelola week {weekKey}
          </Button>
        </Group>

        <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }} mb="lg">
          <Box
            h={6}
            mb="md"
            style={{
              background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))",
            }}
          />
          <Group justify="space-between" align="flex-start" wrap="wrap">
            <Group align="flex-start" gap="sm">
              <ThemeIcon variant="light" radius="xl" size="lg">
                <IconCalendarDue size={18} />
              </ThemeIcon>
              <Stack gap={4}>
                <Title order={3} fw={800} lh={1.2}>
                  Kelola Jadwal Quiz
                </Title>
                <Text size="sm" c="dimmed">
                  {week?.title || `Week ${weekKey}`} — Quiz: {quiz?.title || "Tidak Terhubung"}
                </Text>
              </Stack>
            </Group>
            <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate} disabled={!quiz?.id}>
              Tambah Jadwal
            </Button>
          </Group>
        </Paper>

        {/* ===== Body ===== */}
        {loading ? (
          <Center style={{ height: 200 }}>
            <Loader />
          </Center>
        ) : error ? (
          <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
            {error}
          </Alert>
        ) : !quiz?.id ? (
          <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">
            Week ini belum terhubung dengan Quiz. Silakan hubungkan Quiz terlebih dahulu.
          </Alert>
        ) : schedules.length === 0 ? (
          <Alert color="gray" icon={<IconInfoCircle size={18} />} variant="light">
            Belum ada jadwal yang diatur untuk quiz ini.
          </Alert>
        ) : (
          <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
            <Title order={4} mb="md">
              Daftar Jadwal Aktif ({quiz.title})
            </Title>

            {/* Tabel scrollable untuk layar kecil */}
            <Box style={{ overflowX: "auto" }}>
              <Table striped highlightOnHover verticalSpacing="md" miw={720}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Kelas</Table.Th>
                    <Table.Th>Waktu Mulai</Table.Th>
                    <Table.Th>Batas Waktu (Deadline)</Table.Th>
                    <Table.Th ta="center">Aksi</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {schedules.map((schedule) => (
                    <Table.Tr key={schedule.id}>
                      <Table.Td>
                        <Badge color="blue" variant="light">
                          {schedule.className}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{formatDateTime(schedule.start_time)}</Table.Td>
                      <Table.Td>{formatDateTime(schedule.deadline)}</Table.Td>
                      <Table.Td ta="center">
                        <Group justify="center" gap="xs" wrap="nowrap">
                          <ActionIcon variant="light" color="blue" size="sm" onClick={() => handleOpenEdit(schedule)} aria-label="Edit jadwal">
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon variant="light" color="red" size="sm" onClick={() => handleOpenDelete(schedule)} aria-label="Hapus jadwal">
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Box>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
