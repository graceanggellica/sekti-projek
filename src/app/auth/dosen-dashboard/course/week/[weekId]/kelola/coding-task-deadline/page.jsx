"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Box, Button, Container, Group, Loader, Paper, Stack, Text, ThemeIcon, Title, Center } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { DateTimePicker } from "@mantine/dates";
import { IconArrowLeft, IconCalendarDue, IconCheck, IconInfoCircle } from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useMediaQuery } from "@mantine/hooks";

const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));
const formatDateTime = (isoString) => {
    if (!isoString) return "Belum diatur";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "Belum diatur";
    return d.toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const toLocalISOString = (date) => {
    if (!date) return null;
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, -1);
};

export default function CodingTaskDeadlinePage() {
    const params = useParams();
    const weekKey = useMemo(() => decodeParam(params?.weekId ?? null), [params?.weekId]);
    const isMobile = useMediaQuery("(max-width: 48em)");

    const [week, setWeek] = useState(null);
    const [codingTaskId, setCodingTaskId] = useState(null);
    const [deadline, setDeadline] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const backHref = useMemo(() => `/auth/dosen-dashboard/course/week/${encodeURIComponent(weekKey)}/kelola`, [weekKey]);

    // Load data
    useEffect(() => {
        async function load() {
            setLoading(true);
            setError(null);
            try {
                const res = await fetch("/api/weeks", { cache: "no-store" });
                if (!res.ok) throw new Error("Gagal memuat data week.");
                const payload = await res.json();
                const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];
                const normalizedKey = weekKey.toLowerCase().trim();
                const matched = weeks.find((item) =>
                    [item.slug, String(item.id), String(item.order)].filter(Boolean).some((c) => c.toLowerCase() === normalizedKey)
                );
                if (!matched) throw new Error("Week tidak ditemukan.");
                setWeek(matched);
                const ct = matched.codingTask ?? matched.codingTaskDefinition ?? null;
                if (ct?.id) {
                    setCodingTaskId(ct.id);
                    setDeadline(ct.deadline ? new Date(ct.deadline) : null);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }
        if (weekKey) load();
    }, [weekKey]);

    // Save deadline
    const handleSave = async () => {
        if (!codingTaskId) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/coding-task-definitions/${codingTaskId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ deadline: toLocalISOString(deadline) }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body?.error || "Gagal menyimpan deadline.");
            }
            notifications.show({ title: "Berhasil", message: "Deadline coding task berhasil disimpan.", color: "teal", icon: <IconCheck size={16} /> });
        } catch (err) {
            notifications.show({ title: "Gagal", message: err.message, color: "red" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Box w="100%" mih="100vh">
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
                            <Title order={3} fw={800}>Deadline Coding Task</Title>
                            <Text size="sm" c="dimmed">{week?.title || `Week ${weekKey}`}</Text>
                        </Stack>
                    </Group>
                </Paper>

                {loading ? (
                    <Center h={200}><Loader /></Center>
                ) : error ? (
                    <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">{error}</Alert>
                ) : !codingTaskId ? (
                    <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">
                        Week ini belum memiliki Coding Task. Buat coding task terlebih dahulu.
                    </Alert>
                ) : (
                    <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
                        <Stack gap="lg">
                            <Text size="sm" c="dimmed">
                                Deadline saat ini: <b>{formatDateTime(deadline)}</b>
                            </Text>
                            <DateTimePicker
                                label="Deadline Coding Task"
                                placeholder="Pilih tanggal & waktu deadline"
                                value={deadline}
                                onChange={setDeadline}
                                valueFormat="DD MMM YYYY HH:mm"
                                locale="id"
                                firstDayOfWeek={1}
                                dropdownType={isMobile ? "modal" : "popover"}
                                withSeconds={false}
                                clearable
                                maw={420}
                            />
                            <Group>
                                <Button onClick={handleSave} loading={saving} leftSection={<IconCheck size={16} />}>
                                    Simpan Deadline
                                </Button>
                                <Button variant="default" onClick={() => setDeadline(null)} disabled={saving}>
                                    Hapus Deadline
                                </Button>
                            </Group>
                        </Stack>
                    </Paper>
                )}
            </Container>
        </Box>
    );
}