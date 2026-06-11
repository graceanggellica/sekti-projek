// src/app/auth/dosen-dashboard/course/week/[weekId]/kelola/schedule/page.jsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Badge, Box, Button, Container, Divider, Group, Loader, Modal, Paper, Stack, Table, Text, ThemeIcon, Title, Center, ActionIcon } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { DateTimePicker } from "@mantine/dates";
import { IconArrowLeft, IconCalendarDue, IconCode, IconInfoCircle, IconPlus, IconCheck, IconTrash, IconEdit } from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";

const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));
const formatDateTime = (isoString) => {
  if (!isoString) return "N/A";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const toLocalISOString = (date) => {
  if (!date) return null;
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, -1);
};
const parseDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export default function KelolaJadwalPage() {
  const params = useParams();
  const weekKey = useMemo(() => decodeParam(params?.weekId ?? null), [params?.weekId]);
  const isMobile = useMediaQuery("(max-width: 48em)");

  const [week, setWeek] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Quiz schedule modal
  const [editModalOpened, editModalHandlers] = useDisclosure(false);
  const [deleteModalOpened, deleteModalHandlers] = useDisclosure(false);
  const [saving, setSaving] = useState(false);
  const [activeSchedule, setActiveSchedule] = useState({ id: null, className: "IT", startAt: null, endAt: null });
  const isEditing = activeSchedule.id != null;

  // Coding task schedule
  const [codingTaskId, setCodingTaskId] = useState(null);
  const [codingSchedules, setCodingSchedules] = useState([]);
  const [codingModalOpened, setCodingModalOpened] = useState(false);
  const [codingDeleteModalOpened, setCodingDeleteModalOpened] = useState(false);
  const [savingCoding, setSavingCoding] = useState(false);
  const [activeCodingSchedule, setActiveCodingSchedule] = useState({ id: null, className: "IT", startAt: null, endAt: null });
  const isEditingCoding = activeCodingSchedule.id != null;

  const backHref = useMemo(() => `/auth/dosen-dashboard/course/week/${encodeURIComponent(weekKey)}/kelola`, [weekKey]);

  const loadData = async () => {
    if (!weekKey) { setError("Parameter week tidak valid."); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/weeks", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data week.");
      const payload = await res.json();
      const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];
      const normalizedKey = weekKey.toLowerCase().trim();
      const matchedWeek = weeks.find((item) =>
        [item.slug, String(item.id), String(item.order)].filter(Boolean).some((c) => c.toLowerCase() === normalizedKey)
      );
      if (!matchedWeek) throw new Error("Week tidak ditemukan.");
      setWeek(matchedWeek);
      setQuiz(matchedWeek.quiz);
      setSchedules(
        Array.isArray(matchedWeek.quiz?.schedules)
          ? matchedWeek.quiz.schedules.slice().sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
          : []
      );

      // Coding task schedules
      const ct = matchedWeek.codingTask ?? null;
      if (ct?.id) {
        setCodingTaskId(ct.id);
        // Fetch coding task schedules
        const csRes = await fetch(`/api/coding-task-schedules?coding_task_definition_id=${ct.id}`, { cache: "no-store" });
        if (csRes.ok) {
          const csData = await csRes.json();
          setCodingSchedules(Array.isArray(csData.schedules) ? csData.schedules.sort((a, b) => new Date(a.start_time) - new Date(b.start_time)) : []);
        }
      }
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [weekKey]);

  // Quiz schedule handlers
  const handleOpenEdit = (schedule) => {
    setActiveSchedule({ id: schedule.id, className: schedule.className ?? "IT", startAt: parseDate(schedule.start_time), endAt: parseDate(schedule.deadline) });
    editModalHandlers.open();
  };
  const handleOpenCreate = () => {
    const now = new Date();
    setActiveSchedule({ id: null, className: "IT", startAt: now, endAt: new Date(now.getTime() + 2 * 60 * 60 * 1000) });
    editModalHandlers.open();
  };
  const handleUpdateSchedule = async (e) => {
    e.preventDefault();
    const { className, startAt, endAt } = activeSchedule;
    if (!className || !startAt || !endAt) { notifications.show({ title: "Gagal", message: "Semua field wajib diisi.", color: "red" }); return; }
    const sDate = startAt instanceof Date ? startAt : new Date(startAt);
    const eDate = endAt instanceof Date ? endAt : new Date(endAt);
    if (sDate >= eDate) { notifications.show({ title: "Gagal", message: "Waktu mulai harus lebih awal dari deadline.", color: "red" }); return; }
    setSaving(true);
    try {
      const payload = { className, start_time: toLocalISOString(sDate), deadline: toLocalISOString(eDate) };
      const res = isEditing
        ? await fetch(`/api/schedules/${encodeURIComponent(activeSchedule.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        : await fetch("/api/schedules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, quizId: quiz.id }) });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b?.error || "Gagal menyimpan."); }
      editModalHandlers.close();
      await loadData();
      notifications.show({ title: "Berhasil", message: `Jadwal berhasil ${isEditing ? "diperbarui" : "ditambahkan"}.`, color: "teal", icon: <IconCheck size={16} /> });
    } catch (err) {
      notifications.show({ title: "Gagal", message: err.message, color: "red" });
    } finally { setSaving(false); }
  };
  const handleOpenDelete = (schedule) => {
    setActiveSchedule({ id: schedule.id, className: schedule.className ?? "IT", startAt: parseDate(schedule.start_time), endAt: parseDate(schedule.deadline) });
    deleteModalHandlers.open();
  };
  const handleDeleteSchedule = async () => {
    if (!activeSchedule.id) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(activeSchedule.id)}`, { method: "DELETE" });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b?.error || "Gagal menghapus."); }
      deleteModalHandlers.close();
      await loadData();
      notifications.show({ title: "Berhasil", message: "Jadwal berhasil dihapus.", color: "teal", icon: <IconCheck size={16} /> });
    } catch (err) {
      notifications.show({ title: "Gagal", message: err.message, color: "red" });
    } finally { setSaving(false); }
  };

  // Coding task schedule handlers
  const handleOpenCodingEdit = (schedule) => {
    setActiveCodingSchedule({ id: schedule.id, className: schedule.class_name ?? "IT", startAt: parseDate(schedule.start_time), endAt: parseDate(schedule.deadline) });
    setCodingModalOpened(true);
  };
  const handleOpenCodingCreate = () => {
    const now = new Date();
    setActiveCodingSchedule({ id: null, className: "IT", startAt: now, endAt: new Date(now.getTime() + 2 * 60 * 60 * 1000) });
    setCodingModalOpened(true);
  };
  const handleSaveCodingSchedule = async () => {
    const { className, startAt, endAt } = activeCodingSchedule;
    if (!className || !startAt || !endAt) { notifications.show({ title: "Gagal", message: "Semua field wajib diisi.", color: "red" }); return; }
    const sDate = startAt instanceof Date ? startAt : new Date(startAt);
    const eDate = endAt instanceof Date ? endAt : new Date(endAt);
    if (sDate >= eDate) { notifications.show({ title: "Gagal", message: "Waktu mulai harus lebih awal dari deadline.", color: "red" }); return; }
    setSavingCoding(true);
    try {
      let res;
      if (isEditingCoding) {
        res = await fetch(`/api/coding-task-schedules/${encodeURIComponent(activeCodingSchedule.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ class_name: className, start_time: toLocalISOString(sDate), deadline: toLocalISOString(eDate) }),
        });
      } else {
        res = await fetch("/api/coding-task-schedules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ coding_task_definition_id: codingTaskId, class_name: className, start_time: toLocalISOString(sDate), deadline: toLocalISOString(eDate) }),
        });
      }
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b?.error || "Gagal menyimpan."); }
      setCodingModalOpened(false);
      await loadData();
      notifications.show({ title: "Berhasil", message: `Jadwal coding task berhasil ${isEditingCoding ? "diperbarui" : "ditambahkan"}.`, color: "teal", icon: <IconCheck size={16} /> });
    } catch (err) {
      notifications.show({ title: "Gagal", message: err.message, color: "red" });
    } finally { setSavingCoding(false); }
  };
  const handleOpenCodingDelete = (schedule) => {
    setActiveCodingSchedule({ id: schedule.id, className: schedule.class_name ?? "IT", startAt: parseDate(schedule.start_time), endAt: parseDate(schedule.deadline) });
    setCodingDeleteModalOpened(true);
  };
  const handleDeleteCodingSchedule = async () => {
    if (!activeCodingSchedule.id) return;
    setSavingCoding(true);
    try {
      const res = await fetch(`/api/coding-task-schedules/${encodeURIComponent(activeCodingSchedule.id)}`, { method: "DELETE" });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b?.error || "Gagal menghapus."); }
      setCodingDeleteModalOpened(false);
      await loadData();
      notifications.show({ title: "Berhasil", message: "Jadwal coding task berhasil dihapus.", color: "teal", icon: <IconCheck size={16} /> });
    } catch (err) {
      notifications.show({ title: "Gagal", message: err.message, color: "red" });
    } finally { setSavingCoding(false); }
  };

  return (
    <Box w="100%" mih="100vh">

      {/* Modal Edit/Create Quiz Schedule */}
      <Modal opened={editModalOpened} onClose={editModalHandlers.close} title={<Text fw={700}>{isEditing ? "Edit Jadwal Quiz" : "Tambah Jadwal Baru"}</Text>} centered size={isMobile ? "100%" : "lg"} fullScreen={isMobile}>
        <form onSubmit={handleUpdateSchedule}>
          <Stack gap="md">
            <Group wrap="wrap" gap="sm">
              <Text fw={600} w={100}>Kelas</Text>
              <Group gap="xs">
                {["IT", "DS"].map((k) => (
                  <Button key={k} size="xs" variant={activeSchedule.className === k ? "filled" : "light"} onClick={(e) => { e.preventDefault(); setActiveSchedule((p) => ({ ...p, className: k })); }}>{k}</Button>
                ))}
              </Group>
            </Group>
            <Group align="flex-start" wrap="wrap" gap="md">
              <DateTimePicker key={`start-${activeSchedule.id ?? "new"}`} label="Waktu Mulai" placeholder="Pilih tanggal & waktu" value={activeSchedule.startAt} onChange={(v) => setActiveSchedule((p) => ({ ...p, startAt: v }))} valueFormat="DD MMM YYYY HH:mm" locale="id" firstDayOfWeek={1} dropdownType={isMobile ? "modal" : "popover"} withSeconds={false} clearable maw={420} />
              <DateTimePicker key={`end-${activeSchedule.id ?? "new"}`} label="Deadline" placeholder="Pilih tanggal & waktu" value={activeSchedule.endAt} onChange={(v) => setActiveSchedule((p) => ({ ...p, endAt: v }))} valueFormat="DD MMM YYYY HH:mm" locale="id" firstDayOfWeek={1} dropdownType={isMobile ? "modal" : "popover"} withSeconds={false} minDate={activeSchedule.startAt ?? undefined} clearable maw={420} />
            </Group>
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={editModalHandlers.close} disabled={saving}>Batal</Button>
              <Button type="submit" loading={saving} leftSection={<IconCheck size={16} />}>{isEditing ? "Simpan Perubahan" : "Tambah Jadwal"}</Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      {/* Modal Delete Quiz Schedule */}
      <Modal opened={deleteModalOpened} onClose={deleteModalHandlers.close} title={<Text fw={700}>Hapus Jadwal</Text>} centered size="sm">
        <Stack gap="md">
          <Text>Hapus jadwal untuk kelas <b>{activeSchedule.className}</b>?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={deleteModalHandlers.close} disabled={saving}>Batal</Button>
            <Button color="red" onClick={handleDeleteSchedule} loading={saving} leftSection={<IconTrash size={16} />}>Hapus</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal Edit/Create Coding Task Schedule */}
      <Modal opened={codingModalOpened} onClose={() => setCodingModalOpened(false)} title={<Text fw={700}>{isEditingCoding ? "Edit Jadwal Coding Task" : "Tambah Jadwal Coding Task"}</Text>} centered size={isMobile ? "100%" : "lg"} fullScreen={isMobile}>
        <Stack gap="md">
          <Group wrap="wrap" gap="sm">
            <Text fw={600} w={100}>Kelas</Text>
            <Group gap="xs">
              {["IT", "DS"].map((k) => (
                <Button key={k} size="xs" variant={activeCodingSchedule.className === k ? "filled" : "light"} onClick={() => setActiveCodingSchedule((p) => ({ ...p, className: k }))}>{k}</Button>
              ))}
            </Group>
          </Group>
          <Group align="flex-start" wrap="wrap" gap="md">
            <DateTimePicker key={`cstart-${activeCodingSchedule.id ?? "new"}`} label="Waktu Mulai" placeholder="Pilih tanggal & waktu" value={activeCodingSchedule.startAt} onChange={(v) => setActiveCodingSchedule((p) => ({ ...p, startAt: v }))} valueFormat="DD MMM YYYY HH:mm" locale="id" firstDayOfWeek={1} dropdownType={isMobile ? "modal" : "popover"} withSeconds={false} clearable maw={420} />
            <DateTimePicker key={`cend-${activeCodingSchedule.id ?? "new"}`} label="Deadline" placeholder="Pilih tanggal & waktu" value={activeCodingSchedule.endAt} onChange={(v) => setActiveCodingSchedule((p) => ({ ...p, endAt: v }))} valueFormat="DD MMM YYYY HH:mm" locale="id" firstDayOfWeek={1} dropdownType={isMobile ? "modal" : "popover"} withSeconds={false} minDate={activeCodingSchedule.startAt ?? undefined} clearable maw={420} />
          </Group>
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={() => setCodingModalOpened(false)} disabled={savingCoding}>Batal</Button>
            <Button onClick={handleSaveCodingSchedule} loading={savingCoding} leftSection={<IconCheck size={16} />}>{isEditingCoding ? "Simpan Perubahan" : "Tambah Jadwal"}</Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal Delete Coding Task Schedule */}
      <Modal opened={codingDeleteModalOpened} onClose={() => setCodingDeleteModalOpened(false)} title={<Text fw={700}>Hapus Jadwal Coding Task</Text>} centered size="sm">
        <Stack gap="md">
          <Text>Hapus jadwal untuk kelas <b>{activeCodingSchedule.className}</b>?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setCodingDeleteModalOpened(false)} disabled={savingCoding}>Batal</Button>
            <Button color="red" onClick={handleDeleteCodingSchedule} loading={savingCoding} leftSection={<IconTrash size={16} />}>Hapus</Button>
          </Group>
        </Stack>
      </Modal>

      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Group justify="space-between" mb="lg">
          <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />}>
            Kembali ke kelola week {weekKey}
          </Button>
        </Group>

        <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }} mb="lg">
          <Box h={6} mb="md" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
          <Group align="flex-start" gap="sm">
            <ThemeIcon variant="light" radius="xl" size="lg"><IconCalendarDue size={18} /></ThemeIcon>
            <Stack gap={4}>
              <Title order={3} fw={800}>Kelola Jadwal & Deadline</Title>
              <Text size="sm" c="dimmed">{week?.title || `Week ${weekKey}`}</Text>
            </Stack>
          </Group>
        </Paper>

        {loading ? (
          <Center h={200}><Loader /></Center>
        ) : error ? (
          <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">{error}</Alert>
        ) : (
          <Stack gap="lg">

            {/* Section 1: Jadwal Quiz */}
            <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
              <Group justify="space-between" mb="md" align="center">
                <Group gap="sm">
                  <ThemeIcon variant="light" radius="md" size="md" color="blue"><IconCalendarDue size={16} /></ThemeIcon>
                  <Title order={4} fw={700}>Jadwal Quiz</Title>
                </Group>
                <Button leftSection={<IconPlus size={16} />} size="xs" onClick={handleOpenCreate} disabled={!quiz?.id}>Tambah Jadwal</Button>
              </Group>
              <Divider mb="md" />
              {!quiz?.id ? (
                <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">Week ini belum terhubung dengan Quiz.</Alert>
              ) : schedules.length === 0 ? (
                <Alert color="gray" icon={<IconInfoCircle size={18} />} variant="light">Belum ada jadwal untuk quiz ini.</Alert>
              ) : (
                <Box style={{ overflowX: "auto" }}>
                  <Table striped highlightOnHover verticalSpacing="md" miw={720}>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Kelas</Table.Th>
                        <Table.Th>Waktu Mulai</Table.Th>
                        <Table.Th>Deadline</Table.Th>
                        <Table.Th ta="center">Aksi</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {schedules.map((schedule) => (
                        <Table.Tr key={schedule.id}>
                          <Table.Td><Badge color="blue" variant="light">{schedule.className}</Badge></Table.Td>
                          <Table.Td>{formatDateTime(schedule.start_time)}</Table.Td>
                          <Table.Td>{formatDateTime(schedule.deadline)}</Table.Td>
                          <Table.Td ta="center">
                            <Group justify="center" gap="xs">
                              <ActionIcon variant="light" color="blue" size="sm" onClick={() => handleOpenEdit(schedule)}><IconEdit size={16} /></ActionIcon>
                              <ActionIcon variant="light" color="red" size="sm" onClick={() => handleOpenDelete(schedule)}><IconTrash size={16} /></ActionIcon>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Box>
              )}
            </Paper>

            {/* Section 2: Jadwal Coding Task */}
            <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
              <Group justify="space-between" mb="md" align="center">
                <Group gap="sm">
                  <ThemeIcon variant="light" radius="md" size="md" color="green"><IconCode size={16} /></ThemeIcon>
                  <Title order={4} fw={700}>Jadwal Coding Task</Title>
                </Group>
                <Button leftSection={<IconPlus size={16} />} size="xs" onClick={handleOpenCodingCreate} disabled={!codingTaskId}>Tambah Jadwal</Button>
              </Group>
              <Divider mb="md" />
              {!codingTaskId ? (
                <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">Week ini belum memiliki Coding Task.</Alert>
              ) : codingSchedules.length === 0 ? (
                <Alert color="gray" icon={<IconInfoCircle size={18} />} variant="light">Belum ada jadwal untuk coding task ini.</Alert>
              ) : (
                <Box style={{ overflowX: "auto" }}>
                  <Table striped highlightOnHover verticalSpacing="md" miw={720}>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Kelas</Table.Th>
                        <Table.Th>Waktu Mulai</Table.Th>
                        <Table.Th>Deadline</Table.Th>
                        <Table.Th ta="center">Aksi</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {codingSchedules.map((schedule) => (
                        <Table.Tr key={schedule.id}>
                          <Table.Td><Badge color="teal" variant="light">{schedule.class_name}</Badge></Table.Td>
                          <Table.Td>{formatDateTime(schedule.start_time)}</Table.Td>
                          <Table.Td>{formatDateTime(schedule.deadline)}</Table.Td>
                          <Table.Td ta="center">
                            <Group justify="center" gap="xs">
                              <ActionIcon variant="light" color="blue" size="sm" onClick={() => handleOpenCodingEdit(schedule)}><IconEdit size={16} /></ActionIcon>
                              <ActionIcon variant="light" color="red" size="sm" onClick={() => handleOpenCodingDelete(schedule)}><IconTrash size={16} /></ActionIcon>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Box>
              )}
            </Paper>

          </Stack>
        )}
      </Container>
    </Box>
  );
}