"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Badge, Box, Button, Container, Group, Loader, Modal, Paper, Skeleton, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconArrowLeft, IconInfoCircle, IconVideo, IconWorldUpload, IconPlayerPlay } from "@tabler/icons-react";

const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));
const normalize = (value) => {
  if (value == null) return null;
  const str = String(value).trim();
  return str.length ? str.toLowerCase() : null;
};

const initialVideoForm = { title: "", description: "", url: "", durationSec: null };

export default function KelolaWeekVideoPage({ params }) {
  const resolvedParams = use(params);
  const rawWeekParam = resolvedParams?.weekId ?? resolvedParams?.week ?? null;
  const weekKey = useMemo(() => decodeParam(rawWeekParam), [rawWeekParam]);

  const [weekLoading, setWeekLoading] = useState(true);
  const [weekError, setWeekError] = useState(null);
  const [week, setWeek] = useState(null);

  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState(null);
  const [videoDetails, setVideoDetails] = useState(null);
  const [videoForm, setVideoForm] = useState(initialVideoForm);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const resolvedWeekSegment = useMemo(() => {
    if (week?.order != null) return String(week.order);
    if (week?.id != null) return String(week.id);
    return weekKey;
  }, [week?.order, week?.id, weekKey]);

  const videoId = week?.video?.id ?? null;

  useEffect(() => {
    let cancelled = false;
    async function fetchWeek() {
      try {
        setWeekLoading(true);
        setWeekError(null);
        const res = await fetch("/api/weeks", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat data week");
        const data = await res.json();
        const weeks = Array.isArray(data?.weeks) ? data.weeks : [];
        const normalizedKey = normalize(weekKey);
        const matchedWeek = weeks.find((item) => {
          const slug = normalize(item?.slug);
          const id = normalize(item?.id);
          const order = normalize(item?.order);
          return [slug, id, order].some((c) => c && c === normalizedKey);
        });
        if (!cancelled) {
          if (!matchedWeek) throw new Error("Week tidak ditemukan");
          setWeek(matchedWeek);
        }
      } catch (err) {
        if (!cancelled) {
          setWeek(null);
          setWeekError(err?.message || "Terjadi kesalahan saat memuat week");
        }
      } finally {
        if (!cancelled) setWeekLoading(false);
      }
    }
    if (weekKey) fetchWeek();
    else {
      setWeek(null);
      setWeekError("Parameter week tidak valid");
      setWeekLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [weekKey]);

  useEffect(() => {
    let cancelled = false;
    async function loadVideo() {
      if (!videoId) {
        setVideoDetails(null);
        setVideoForm(initialVideoForm);
        setVideoLoading(false);
        setVideoError(null);
        return;
      }
      try {
        setVideoLoading(true);
        setVideoError(null);
        const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}`, { cache: "no-store" });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || "Gagal memuat video");
        }
        const videoData = await res.json();
        if (!cancelled) {
          setVideoDetails(videoData || null);
          setVideoForm({
            title: videoData?.title || "",
            description: videoData?.description || "",
            url: videoData?.url || "",
            durationSec: videoData?.durationSec ?? videoData?.duration_sec ?? null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setVideoDetails(null);
          setVideoForm(initialVideoForm);
          setVideoError(err?.message || "Terjadi kesalahan saat memuat video");
        }
      } finally {
        if (!cancelled) setVideoLoading(false);
      }
    }
    loadVideo();
    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const handleFormChange = (field, value) => setVideoForm((prev) => ({ ...prev, [field]: value }));

  const validateVideoForm = () => {
    if (!videoForm.title.trim()) {
      setSaveMessage({ type: "error", text: "Judul video wajib diisi." });
      return false;
    }
    if (!videoForm.url.trim()) {
      setSaveMessage({ type: "error", text: "URL video wajib diisi." });
      return false;
    }
    return true;
  };

  const handleSaveVideo = async () => {
    if (!videoId) return;
    if (!validateVideoForm()) return;
    try {
      setSaving(true);
      setSaveMessage(null);
      const payload = {
        title: videoForm.title,
        description: videoForm.description,
        url: videoForm.url,
        durationSec: videoForm.durationSec != null && videoForm.durationSec !== "" ? Number(videoForm.durationSec) : null,
      };
      const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || body?.message || "Gagal menyimpan perubahan video");
      }
      const updatedVideo = await res.json();
      setVideoDetails(updatedVideo);
      setVideoForm({
        title: updatedVideo?.title || "",
        description: updatedVideo?.description || "",
        url: updatedVideo?.url || "",
        durationSec: updatedVideo?.durationSec ?? updatedVideo?.duration_sec ?? null,
      });
      setSaveMessage({ type: "success", text: "Perubahan video berhasil disimpan." });
    } catch (err) {
      setSaveMessage({ type: "error", text: err?.message || "Terjadi kesalahan saat menyimpan video." });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmSave = async () => {
    await handleSaveVideo();
    setConfirmOpen(false);
  };

  // ===== UI =====
  const isNarrow = useMediaQuery("(max-width: 520px)");
  const showActionBar = !weekLoading && !videoLoading && !weekError && !videoError && !!week && !!videoId;

  const renderContent = () => {
    if (weekLoading) {
      return (
        <Stack gap="lg" py="xl">
          <Skeleton height={32} width="60%" />
          <Skeleton height={200} />
          <Skeleton height={32} width="40%" />
        </Stack>
      );
    }
    if (weekError)
      return (
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          {weekError}
        </Alert>
      );
    if (!week)
      return (
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          Week tidak ditemukan.
        </Alert>
      );
    if (!videoId)
      return (
        <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">
          Week ini belum memiliki video yang terhubung.
        </Alert>
      );
    if (videoLoading)
      return (
        <Paper withBorder radius="lg" p="lg">
          <Group justify="center" py="xl">
            <Loader color="teal" />
          </Group>
        </Paper>
      );
    if (videoError)
      return (
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          {videoError}
        </Alert>
      );

    return (
      <Stack gap="lg" pb={84 /* ruang untuk sticky bar */}>
        <Paper withBorder radius="lg" p="lg">
          {/* Aksen gradien tipis di atas */}
          <Box h={6} mb="sm" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
          <Stack gap="md">
            <Group gap="sm" align="center" wrap="wrap">
              <IconVideo size={18} color="var(--mantine-color-teal-6)" />
              <Title order={4} style={{ lineHeight: 1.2 }}>
                Kelola Video
              </Title>
              <Badge color="teal" variant="light">
                Week {week.order ?? week.id ?? weekKey}
              </Badge>
            </Group>

            {saveMessage ? (
              <Alert color={saveMessage.type === "success" ? "teal" : "red"} icon={<IconInfoCircle size={18} />} variant="light">
                {saveMessage.text}
              </Alert>
            ) : null}

            <SimpleGrid cols={{ base: 1 }} spacing="md">
              <TextInput label="Judul Video" placeholder="Masukkan judul video" value={videoForm.title} onChange={(e) => handleFormChange("title", e.currentTarget.value)} styles={{ label: { fontWeight: 600 } }} />
              <TextInput
                label="URL Video"
                placeholder="https://..."
                value={videoForm.url}
                onChange={(e) => handleFormChange("url", e.currentTarget.value)}
                leftSection={<IconWorldUpload size={16} />}
                styles={{ label: { fontWeight: 600 } }}
              />
            </SimpleGrid>

            <Textarea label="Deskripsi" placeholder="Deskripsi video (opsional)" value={videoForm.description} onChange={(e) => handleFormChange("description", e.currentTarget.value)} minRows={3} />
          </Stack>
        </Paper>
      </Stack>
    );
  };

  return (
    <Container size="xl" py="xl">
      {/* Modal konfirmasi simpan */}
      <Modal opened={confirmOpen} onClose={() => setConfirmOpen(false)} title="Konfirmasi Simpan" centered>
        <Stack gap="md">
          <Text>Apakah Anda yakin ingin menyimpan perubahan pada video ini?</Text>
          <Group justify="flex-end" wrap="wrap">
            <Button variant="default" onClick={() => setConfirmOpen(false)} disabled={saving}>
              Tidak
            </Button>
            <Button color="teal" onClick={handleConfirmSave} loading={saving}>
              Ya, Simpan
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Back link */}
      <Button component={Link} href={`/auth/dosen-dashboard/course/week/${encodeURIComponent(resolvedWeekSegment || "")}/kelola`} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />} mb="lg">
        Kembali ke kelola week
      </Button>

      {renderContent()}

      {/* Sticky action bar bawah */}
      {showActionBar && (
        <Box
          pos="sticky"
          bottom={0}
          style={{
            backdropFilter: "saturate(180%) blur(6px)",
            background: "color-mix(in oklab, var(--mantine-color-body) 88%, transparent)",
            borderTop: "1px solid var(--mantine-color-gray-3)",
          }}
        >
          <Container size="xl" py="sm">
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Text size="sm" c="dimmed">
                Pastikan data sudah benar sebelum menyimpan.
              </Text>
              <Group gap="sm" grow={isNarrow}>
                {videoForm.url ? (
                  <Button variant="light" leftSection={<IconPlayerPlay size={16} />} component="a" href={videoForm.url} target="_blank" rel="noopener noreferrer" radius="xl">
                    Buka Video
                  </Button>
                ) : null}
                <Button
                  color="teal"
                  radius="xl"
                  onClick={() => {
                    setSaveMessage(null);
                    setConfirmOpen(true);
                  }}
                  loading={saving}
                >
                  Simpan Perubahan
                </Button>
              </Group>
            </Group>
          </Container>
        </Box>
      )}
    </Container>
  );
}
