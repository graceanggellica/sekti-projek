// src/app/auth/dashboard/course/week/[week]/feedback/page.jsx
"use client";

import { Container, Title, Text, Card, Group, Button, Stack, FileInput, Image, Paper, Modal, Loader, Skeleton } from "@mantine/core";
import { IconUpload, IconCheck } from "@tabler/icons-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { useUser } from "@/hooks/useUser";
import Link from "next/link";

export default function WeekFeedbackPage() {
  // --- Inisialisasi Hook dan State ---
  const router = useRouter();
  const { week } = useParams();
  const weekKey = Array.isArray(week) ? week[0] : week;
  const { user, isLoading: isLoadingUser } = useUser();
  const userClassName = user?.className || user?.class_name || null;

  // --- PELACAKAN xAPI: Impor semua fungsi yang dibutuhkan ---
  const { isReady, trackPageView, trackInteraction, trackFileSelected, trackFeedbackSubmitted, trackFeedbackFailed } = useXapiTracking();

  const [feedbackLink, setFeedbackLink] = useState("");
  const [isLoadingLink, setIsLoadingLink] = useState(true);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // --- PELACAKAN xAPI: Siapkan ID objek utama dan konteks halaman ---
  const feedbackObjectId = useMemo(() => `/auth/dashboard/course/week/${weekKey}/feedback`, [weekKey]);
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  // --- PELACAKAN xAPI: Lacak saat halaman ini dilihat ---
  useEffect(() => {
    if (isReady) {
      trackPageView(`Halaman Feedback - Minggu ${weekKey}`, currentPageUrl);
    }
  }, [isReady, weekKey]);

  // Efek untuk Mengambil Link Feedback dari database
  useEffect(() => {
    async function loadLink() {
      setIsLoadingLink(true);
      try {
        const params = new URLSearchParams();
        if (weekKey) params.set("week_slug", String(weekKey));
        if (userClassName) params.set("class_name", String(userClassName));

        const res = await fetch(`/api/week-feedback-links?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || `HTTP ${res.status}`);
        }

        const payload = await res.json();
        const links = Array.isArray(payload?.links) ? payload.links : [];

        const normalizedClass = String(userClassName || "").toLowerCase();
        const preferredLink =
          links.find((link) => typeof link.class_name === "string" && link.class_name.toLowerCase() === normalizedClass) ||
          links.find((link) => !link.class_name) ||
          null;

        const finalLink = preferredLink?.url?.trim() || `Link Belum Tersedia - ${encodeURIComponent(String(weekKey || ""))}`;
        setFeedbackLink(finalLink);
      } catch (error) {
        console.error("Gagal memuat link feedback:", error);
        setFeedbackLink(`Link Belum Tersedia - ${encodeURIComponent(String(weekKey || ""))}`);
      } finally {
        setIsLoadingLink(false);
      }
    }

    loadLink();
  }, [weekKey, userClassName]);

  // --- Event Handler dengan Pelacakan xAPI yang Diperbarui ---

  const handleFileChange = (selectedFile) => {
    setFile(selectedFile);
    setPreview(selectedFile ? URL.createObjectURL(selectedFile) : null);
    // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
    if (isReady) trackFileSelected(feedbackObjectId, selectedFile, currentPageUrl);
  };

  const handleUploadFeedback = async () => {
    if (!file) return;
    setIsSending(true);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/feedbacks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          week_key: weekKey,
          form_link: feedbackLink,
          screenshot_data_url: String(dataUrl),
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || `HTTP status ${res.status}`);
      }

      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      if (isReady) trackFeedbackSubmitted(feedbackObjectId, weekKey, file, currentPageUrl);

      localStorage.setItem(`feedback:${weekKey}:completed`, "true");
      router.push(`/auth/dashboard/course/week/${weekKey}`);
    } catch (e) {
      alert(`Gagal mengirim feedback: ${e.message}`);
      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      if (isReady) trackFeedbackFailed(feedbackObjectId, weekKey, e.message, currentPageUrl);
    } finally {
      setIsSending(false);
      setShowConfirmModal(false);
    }
  };

  // --- PELACAKAN xAPI: Helper yang diperbarui dengan konteks ---
  const handleTrackInteraction = (id, name) => {
    if (isReady) trackInteraction(id, name, currentPageUrl);
  };
  const createInteractionHandler = (id, name) => () => handleTrackInteraction(id, name);

  const isLoading = isLoadingUser || isLoadingLink;

  return (
    <Container size="xl" py="md" pt={0}>
      <Group justify="space-between" mb="md">
        <Title order={2}>Weekly Feedback — Week {weekKey}</Title>
        <Button
          variant="subtle"
          onClick={() => {
            // --- PELACAKAN xAPI: Tombol kembali kini dilacak ---
            handleTrackInteraction("feedback-page#back-button", `Tombol: Kembali (dari week ${weekKey})`);
            router.back();
          }}
        >
          Kembali
        </Button>
      </Group>

      <Card withBorder radius="md" p="lg">
        <Stack gap="md">
          {isLoading ? (
            <Skeleton height={80} />
          ) : (
            <>
              <Text>
                Silakan mengisi feedback di tautan berikut:{" "}
                <a
                  href={feedbackLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  // --- PELACAKAN xAPI: ID Elemen distandardisasi ---
                  onClick={createInteractionHandler("feedback-page#external-form-link", `Buka Form Feedback (external) - Week ${weekKey}`)}
                  style={{ color: "var(--mantine-color-blue-7)", fontWeight: 600 }}
                >
                  {feedbackLink}
                </a>
              </Text>
              <Text c="dimmed">Setelah mengisi, unggah bukti screenshot pada kolom di bawah ini.</Text>
            </>
          )}

          <FileInput
            label="Unggah Screenshot Feedback"
            placeholder="Pilih file gambar (PNG/JPG)"
            leftSection={<IconUpload size={16} />}
            accept="image/png,image/jpeg,image/jpg"
            value={file}
            onChange={handleFileChange}
            clearable
            disabled={isLoading}
          />

          {preview && (
            <Paper withBorder p="xs" radius="md">
              <Image src={preview} alt="Preview screenshot" radius="md" fit="contain" h={320} />
            </Paper>
          )}

          <Group>
            <Button
              color="teal"
              leftSection={<IconCheck size={16} />}
              disabled={!file || isSending || isLoading}
              onClick={() => {
                // --- PELACAKAN xAPI: ID Elemen distandardisasi ---
                handleTrackInteraction("feedback-page#submit-button", `Tombol Kirim Bukti - Week ${weekKey}`);
                setShowConfirmModal(true);
              }}
            >
              Kirim Bukti
            </Button>
            <Button variant="light" component={Link} href={`/auth/dashboard/course/week/${weekKey}`} onClick={createInteractionHandler("feedback-page#back-to-week-button", `Tombol Kembali ke Week ${weekKey}`)}>
              Kembali ke Week
            </Button>
          </Group>
        </Stack>
      </Card>

      <Modal opened={showConfirmModal} onClose={() => setShowConfirmModal(false)} title="Kirim Bukti Feedback?" centered>
        <Text mb="md">Pastikan screenshot sudah benar. Setelah dikirim, progress akan dianggap selesai.</Text>
        <Group justify="end">
          <Button
            variant="default"
            onClick={() => {
              // --- PELACAKAN xAPI: ID Elemen distandardisasi ---
              handleTrackInteraction("feedback-page#confirm-modal-batal", `Batal Kirim (Modal) - Week ${weekKey}`);
              setShowConfirmModal(false);
            }}
          >
            Batal
          </Button>
          <Button
            color="teal"
            loading={isSending}
            onClick={() => {
              // --- PELACAKAN xAPI: ID Elemen distandardisasi ---
              handleTrackInteraction("feedback-page#confirm-modal-kirim", `Konfirmasi Kirim (Modal) - Week ${weekKey}`);
              handleUploadFeedback();
            }}
          >
            Ya, Kirim
          </Button>
        </Group>
      </Modal>
    </Container>
  );
}
