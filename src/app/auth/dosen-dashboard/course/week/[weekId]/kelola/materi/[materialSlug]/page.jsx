// src/app/auth/dosen-dashboard/course/week/[weekId]/kelola/materi/[slug]/page.jsx
"use client";

import { use, useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ActionIcon, Alert, Badge, Box, Button, Center, Container, Group, Loader, Modal, Paper, Progress, Select, Stack, Text, ThemeIcon, Title, TextInput, Textarea } from "@mantine/core";
import { IconArrowLeft, IconChevronLeft, IconChevronRight, IconDownload, IconInfoCircle, IconPresentation, IconPlus, IconCheck, IconCode, IconSparkles, IconTrash, IconPencil } from "@tabler/icons-react";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import ManualSlides from "@/components/ManualSlides";
import CodeEmbedSlide from "@/components/CodeEmbedSlide";

const RevealDeck = dynamic(() => import("@/components/RevealDeck"), { ssr: false });

function decodeParam(param) {
  if (Array.isArray(param)) return decodeURIComponent(param[0] ?? "");
  return decodeURIComponent(param ?? "");
}

const POLLING_INTERVAL_MS = 4000;
const POLLING_MAX_ATTEMPTS = 45;

// ============== Modal untuk Menambah Slide Kode ==============
// Modal untuk Menambah Slide Kode - FIXED VERSION
function AddCodeSlideModal({ opened, close, onSave, materialSlug, insertionIndex }) {
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // State baru untuk menyimpan workspace ID yang sebenarnya
  const [actualWorkspaceId, setActualWorkspaceId] = useState(null);

  useEffect(() => {
    if (opened) {
      async function fetchProjects() {
        setLoadingProjects(true);
        setError(null);
        try {
          const res = await fetch("/api/workspaceProjects?scope=own&include=workspaces");
          if (!res.ok) throw new Error("Gagal memuat workspace");
          const data = await res.json();
          setProjects(
            Array.isArray(data.projects)
              ? data.projects.map((p) => ({
                  label: p.title,
                  value: p.id,
                  workspaces: p.workspaces,
                }))
              : []
          );
        } catch (err) {
          setError(err.message);
        } finally {
          setLoadingProjects(false);
        }
      }
      fetchProjects();
    } else {
      // Reset semua state saat modal ditutup
      setProjects([]);
      setSelectedProject(null);
      setFiles([]);
      setSelectedFile(null);
      setActualWorkspaceId(null);
      setError(null);
    }
  }, [opened]);

  useEffect(() => {
    async function fetchFiles() {
      if (!selectedProject) {
        setFiles([]);
        setSelectedFile(null);
        setActualWorkspaceId(null);
        return;
      }

      // **PERBAIKAN UTAMA: Ambil workspace ID yang benar**
      const projectData = projects.find((p) => p.value === selectedProject);
      const primaryWorkspaceId = projectData?.workspaces?.[0]?.id;

      if (!primaryWorkspaceId) {
        setError("Project tidak memiliki workspace.");
        return;
      }

      // Simpan workspace ID yang sebenarnya
      setActualWorkspaceId(primaryWorkspaceId);

      setLoadingFiles(true);
      setError(null);
      try {
        const res = await fetch(`/api/workspaces/${primaryWorkspaceId}`);
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || "Gagal memuat file dari workspace");
        }
        const data = await res.json();
        const codeContent = JSON.parse(data.workspace?.code_content || "{}");
        setFiles(Array.isArray(codeContent.order) ? codeContent.order.map((key) => ({ label: key, value: key })) : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingFiles(false);
      }
    }
    fetchFiles();
  }, [selectedProject, projects]);

  const handleSave = async () => {
    if (!actualWorkspaceId || !selectedFile) {
      setError("Project dan file harus dipilih.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // **PERBAIKAN: Gunakan actualWorkspaceId, bukan selectedProject**
      await onSave({
        type: "CODE_EMBED",
        insertAt: insertionIndex,
        payload: {
          workspaceId: actualWorkspaceId, // ✅ Ini adalah WORKSPACE ID yang benar
          filePath: selectedFile,
          codeKey: selectedFile,
        },
      });
      close();
    } catch (err) {
      setError(err.message || "Gagal menyimpan slide baru.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={opened} onClose={close} title="Sisipkan Slide Kode dari Workspace" centered size="md">
      <Stack gap="md">
        {error && (
          <Alert color="red" title="Error">
            {error}
          </Alert>
        )}
        <Select label="Pilih Workspace Project" placeholder={loadingProjects ? "Memuat..." : "Pilih project"} data={projects} value={selectedProject} onChange={setSelectedProject} disabled={loadingProjects} searchable />
        <Select label="Pilih File Kode" placeholder={loadingFiles ? "Memuat file..." : "Pilih file"} data={files} value={selectedFile} onChange={setSelectedFile} disabled={!selectedProject || loadingFiles} />

        {/* Debug info - hapus setelah testing */}
        {actualWorkspaceId && (
          <Text size="xs" c="dimmed">
            Workspace ID: {actualWorkspaceId}
          </Text>
        )}

        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={close}>
            Batal
          </Button>
          <Button onClick={handleSave} loading={saving} disabled={!selectedFile || !actualWorkspaceId} color="teal">
            Sisipkan Slide
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

// ============== Komponen Preview Slide yang Didesain Ulang ==============
function SlidePreview({ slides, activeIndex, onSlideClick, onAddClick, onDeleteClick, deleteLoadingId, isMobile }) {
  const PREVIEWS_PER_PAGE = isMobile ? 4 : 8;
  const [currentPage, setCurrentPage] = useState(0);
  const totalPages = Math.ceil(slides.length / PREVIEWS_PER_PAGE);

  useEffect(() => {
    const targetPage = Math.floor(activeIndex / PREVIEWS_PER_PAGE);
    if (targetPage !== currentPage) {
      setCurrentPage(targetPage);
    }
  }, [activeIndex, currentPage, PREVIEWS_PER_PAGE]);

  const handlePrevPage = () => setCurrentPage((p) => Math.max(0, p - 1));
  const handleNextPage = () => setCurrentPage((p) => Math.min(totalPages - 1, p + 1));

  const startIndex = currentPage * PREVIEWS_PER_PAGE;
  const endIndex = startIndex + PREVIEWS_PER_PAGE;
  const visibleSlides = slides.slice(startIndex, endIndex);

  return (
    <Box mb="lg">
      {/* Header Section */}
      <Group justify="space-between" mb="sm" wrap="wrap">
        <Group gap="xs">
          <ThemeIcon size="sm" variant="light" color="gray">
            <IconPresentation size={14} />
          </ThemeIcon>
          <Text size="sm" fw={600} c="dimmed">
            Slide Previews
          </Text>
          <Badge size="xs" variant="light" color="gray">
            {slides.length} slides
          </Badge>
        </Group>

        {totalPages > 1 && (
          <Group gap="xs">
            <ActionIcon onClick={handlePrevPage} disabled={currentPage === 0} variant="subtle" size="sm" color="gray">
              <IconChevronLeft size={16} />
            </ActionIcon>
            <Text size="xs" c="dimmed">
              {currentPage + 1} / {totalPages}
            </Text>
            <ActionIcon onClick={handleNextPage} disabled={currentPage >= totalPages - 1} variant="subtle" size="sm" color="gray">
              <IconChevronRight size={16} />
            </ActionIcon>
          </Group>
        )}
      </Group>

      {/* Grid Layout untuk Preview Slides */}
      <Box
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(auto-fill, minmax(140px, 1fr))",
          gap: "12px",
          padding: "16px",
          background: "var(--mantine-color-gray-0)",
          borderRadius: "var(--mantine-radius-md)",
          border: "1px solid var(--mantine-color-gray-2)",
        }}
      >
          {visibleSlides.map((slide, index) => {
            const actualIndex = startIndex + index;
            const isActive = actualIndex === activeIndex;
            const canDelete = Boolean(slide.slideId);
            const thumbnail = slide.thumbnailUrl || "https://via.placeholder.com/150/cccccc/000000?text=Slide";

            return (
              <Box key={slide.key || actualIndex} style={{ position: "relative" }}>
              {/* Slide Thumbnail */}
              <Box
                component="button"
                onClick={() => onSlideClick(actualIndex)}
                style={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  border: isActive ? "3px solid var(--mantine-color-teal-5)" : "2px solid var(--mantine-color-gray-3)",
                  borderRadius: "var(--mantine-radius-md)",
                  overflow: "hidden",
                  cursor: "pointer",
                  padding: 0,
                  background: "white",
                  position: "relative",
                  transition: "all 0.2s ease",
                  boxShadow: isActive ? "0 4px 12px rgba(20, 184, 166, 0.2)" : "0 2px 4px rgba(0, 0, 0, 0.05)",
                }}
                onMouseEnter={(e) => {
                  const val = e?.currentTarget || e?.target;
                  if (!isActive && val) {
                    val.style.transform = "translateY(-2px)";
                    val.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.1)";
                  }
                }}
                onMouseLeave={(e) => {
                  const val = e?.currentTarget || e?.target;
                  if (!isActive && val) {
                    val.style.transform = "translateY(0)";
                    val.style.boxShadow = "0 2px 4px rgba(0, 0, 0, 0.05)";
                  }
                }}
              >
                  <img
                    src={thumbnail}
                  alt={`Slide ${actualIndex + 1}`}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />

                {/* Slide Number Badge */}
                <Box
                  style={{
                    position: "absolute",
                    top: 6,
                    left: 6,
                    background: isActive ? "var(--mantine-color-teal-5)" : "rgba(0, 0, 0, 0.6)",
                    color: "white",
                    padding: "2px 8px",
                    borderRadius: "var(--mantine-radius-sm)",
                    fontSize: "11px",
                    fontWeight: 600,
                  }}
                >
                  {actualIndex + 1}
                </Box>

                {/* Active Indicator */}
                {isActive && (
                  <Box
                    style={{
                      position: "absolute",
                      bottom: 6,
                      right: 6,
                    }}
                  >
                    <ThemeIcon size="sm" radius="xl" color="teal">
                      <IconCheck size={12} />
                    </ThemeIcon>
                  </Box>
                )}
              </Box>

              {/* Add Slide Button (Desktop Only) */}
                {!isMobile && (
                  <Box
                    style={{
                      position: "absolute",
                      bottom: -12,
                      left: "50%",
                      transform: "translateX(-50%)",
                      zIndex: 10,
                      display: "flex",
                      gap: 8,
                    }}
                    onMouseEnter={(e) => {
                      const buttons = e.currentTarget?.querySelectorAll("button");
                      buttons?.forEach((btn) => {
                        btn.style.opacity = "1";
                      });
                    }}
                    onMouseLeave={(e) => {
                      const buttons = e.currentTarget?.querySelectorAll("button");
                      buttons?.forEach((btn) => {
                        btn.style.opacity = "0";
                      });
                    }}
                >
                    <ActionIcon
                      variant="filled"
                      color="teal"
                      radius="xl"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddClick(actualIndex + 1);
                      }}
                      title="Sisipkan slide baru setelah ini"
                      style={{
                        opacity: 0,
                        transition: "opacity 0.2s ease",
                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                      }}
                    >
                      <IconPlus size={14} />
                    </ActionIcon>
                    {canDelete && (
                      <ActionIcon
                        variant="filled"
                        color="red"
                        radius="xl"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteClick(slide.slideId, actualIndex);
                        }}
                        title="Hapus slide ini"
                        style={{
                          opacity: 0,
                          transition: "opacity 0.2s ease",
                          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
                        }}
                        disabled={deleteLoadingId === slide.slideId}
                      >
                        {deleteLoadingId === slide.slideId ? <Loader size="xs" color="white" /> : <IconTrash size={14} />}
                      </ActionIcon>
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>

        {/* Mobile: Add Slide Button */}
        {isMobile && (
          <Group justify="center" mt="md">
            <Button variant="light" size="xs" leftSection={<IconPlus size={14} />} onClick={() => onAddClick(activeIndex + 1)} color="teal">
              Tambah Slide Setelah #{activeIndex + 1}
            </Button>
            {slides[activeIndex]?.slideId && (
              <Button
                variant="light"
                size="xs"
                color="red"
                leftSection={deleteLoadingId === slides[activeIndex].slideId ? <Loader size="xs" /> : <IconTrash size={14} />}
                onClick={() => onDeleteClick(slides[activeIndex].slideId, activeIndex)}
                disabled={deleteLoadingId === slides[activeIndex].slideId}
              >
                {deleteLoadingId === slides[activeIndex].slideId ? "Menghapus..." : "Hapus Slide Ini"}
              </Button>
            )}
          </Group>
        )}
      </Box>
    );
  }

// ============== Komponen Utama ==============
export default function KelolaMateriPage({ params }) {
  const { weekId, materialSlug } = use(params);
  const resolvedWeekId = useMemo(() => decodeParam(weekId), [weekId]);
  const resolvedSlug = useMemo(() => decodeParam(materialSlug), [materialSlug]);

  const isMobile = useMediaQuery("(max-width: 48em)");

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [totalSlides, setTotalSlides] = useState(0);
  const [isLastSlide, setIsLastSlide] = useState(false);
  const [slidePreviews, setSlidePreviews] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [generateSuccess, setGenerateSuccess] = useState(false);
  const [deleteLoadingId, setDeleteLoadingId] = useState(null);
  const deckRef = useRef(null);
  const pollingRef = useRef(null);
  const pollingAttemptsRef = useRef(0);
  const successTimeoutRef = useRef(null);

  const [addModalOpened, addModalHandlers] = useDisclosure(false);
  const [insertionIndex, setInsertionIndex] = useState(0);
  const [saveMessage, setSaveMessage] = useState(null);
  const [editModalOpened, editModalHandlers] = useDisclosure(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const deckOptions = useMemo(() => ({ transition: "fade", controlsLayout: "edges", embedded: true, hash: false, slideNumber: true }), []);

  const generatedSlideSections = useMemo(() => {
    if (!Array.isArray(material?.slideRecords) || material.slideRecords.length === 0) return [];

    return material.slideRecords.map((slide, idx) => {
      const key = slide?.id ?? `${material?.slug ?? "material"}-slide-${idx}`;

      // Perubahan utama di sini:
      if (slide.kind === "CODE_EMBED" && slide.payload) {
        return (
          <section key={key} data-kind="CODE_EMBED">
            {/* Gunakan komponen baru untuk merender kode */}
            <CodeEmbedSlide payload={slide.payload} />
          </section>
        );
      }

      if ((slide?.kind === "PDF_PAGE" || !slide?.kind) && slide?.assetUrl) {
        return (
          <section key={key} data-kind={slide?.kind ?? "PDF_PAGE"}>
            <Box component="img" src={slide.assetUrl} alt={`Slide ${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </section>
        );
      }

      return (
        <section key={key} data-kind={slide?.kind ?? "UNKNOWN"}>
          <Center h="100%">
            <Text c="dimmed">Tipe slide tidak didukung.</Text>
          </Center>
        </section>
      );
    });
  }, [material?.slideRecords, material?.slug]);

  const hasGeneratedSlides = generatedSlideSections.length > 0;

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    pollingAttemptsRef.current = 0;
  }, []);

  const loadMaterial = useCallback(
    async ({ silent = false } = {}) => {
      if (!resolvedSlug) {
        if (!silent) {
          setError("Slug materi tidak valid");
          setMaterial(null);
          setLoading(false);
        }
        return null;
      }

      if (!silent) {
        setLoading(true);
        setError(null);
      }

      try {
        const slidesPromise = fetch(`/api/materials/${encodeURIComponent(resolvedSlug)}/slides`, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null));
        const manifestPromise = fetch(`/materials/${resolvedSlug}/manifest.json`, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null));

        const [slidesPayload, manifest] = await Promise.all([slidesPromise, manifestPromise]);
        const materialFromApi = slidesPayload?.material ?? null;

        if (!manifest && !materialFromApi) throw new Error("Materi tidak ditemukan");

        const materialData = {
          slug: resolvedSlug,
          title: materialFromApi?.title || manifest?.title || resolvedSlug,
          description: materialFromApi?.description ?? manifest?.description ?? "",
          pdfUrl: materialFromApi?.pdfUrl ?? manifest?.pdfUrl ?? null,
          totalSlides: materialFromApi?.totalSlides ?? manifest?.totalSlides ?? 0,
          slideRecords: Array.isArray(materialFromApi?.slides) ? materialFromApi.slides : [],
          deckFile: manifest?.deckFile ?? null,
          manualSlides: Array.isArray(manifest?.slides) ? manifest.slides : [],
        };
        setMaterial(materialData);

        if (Array.isArray(materialData.slideRecords) && materialData.slideRecords.length > 0) {
          setSlidePreviews(
            materialData.slideRecords.map((slide, idx) => ({
              key: slide.id || idx,
              slideId: slide.id || null,
              kind: slide.kind,
              thumbnailUrl:
                slide.kind === "CODE_EMBED"
                  ? "https://via.placeholder.com/150/2d3e50/ffffff?text=Code"
                  : slide.assetUrl || "https://via.placeholder.com/150/cccccc/000000?text=Slide",
            }))
          );
        } else if (Array.isArray(materialData.manualSlides) && materialData.manualSlides.length > 0) {
          setSlidePreviews(
            materialData.manualSlides.map((slide, idx) => ({
              key: idx,
              slideId: null,
              kind: "MANUAL",
              thumbnailUrl:
                typeof slide === "string"
                  ? `/materials/${resolvedSlug}/slides/${slide}`
                  : `/materials/${resolvedSlug}/${slide?.src ?? ""}`,
            }))
          );
        } else {
          setSlidePreviews([]);
        }

        return materialData;
      } catch (err) {
        console.error("KelolaMateriPage load error", err);
        if (!silent) {
          setError(err?.message || "Gagal memuat materi");
          setMaterial(null);
          setSlidePreviews([]);
        }
        return null;
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [resolvedSlug]
  );

  const startPolling = useCallback(() => {
    stopPolling();
    pollingAttemptsRef.current = 0;

    const attemptFetch = async () => {
      pollingAttemptsRef.current += 1;
      const data = await loadMaterial({ silent: true });
      const hasSlidesReady = Array.isArray(data?.slideRecords) && data.slideRecords.length > 0;

      if (hasSlidesReady) {
        stopPolling();
        setIsGenerating(false);
        setGenerateError("");
        setGenerateSuccess(true);
        if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
        successTimeoutRef.current = setTimeout(() => setGenerateSuccess(false), 4000);
        return true;
      }

      if (pollingAttemptsRef.current >= POLLING_MAX_ATTEMPTS) {
        stopPolling();
        setIsGenerating(false);
        setGenerateError("Proses generate membutuhkan waktu lebih lama dari perkiraan. Silakan coba lagi atau periksa server.");
      }
      return false;
    };

    // lakukan percobaan awal segera dan hanya lanjutkan jika belum berhasil
    attemptFetch().then((done) => {
      if (done) return;
      pollingRef.current = setInterval(() => {
        attemptFetch();
      }, POLLING_INTERVAL_MS);
    });
  }, [loadMaterial, stopPolling]);

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  useEffect(() => {
    if (editModalOpened && material) {
      setEditTitle(material.title ?? "");
      setEditDescription(material.description ?? "");
    }
  }, [editModalOpened, material]);

  const handleGenerateSlides = useCallback(async () => {
    if (!resolvedSlug) return;
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }
    setIsGenerating(true);
    setGenerateError("");
    setGenerateSuccess(false);
    stopPolling();
    try {
      const res = await fetch(`/api/materials/${encodeURIComponent(resolvedSlug)}/generate-slides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate: true }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal memulai proses generate slides");
      }
      startPolling();
    } catch (err) {
      console.error("Trigger generate slides error", err);
      setIsGenerating(false);
      setGenerateError(err?.message || "Gagal memulai proses generate slides");
    }
  }, [resolvedSlug, startPolling, stopPolling]);

  useEffect(() => {
    setCurrentSlide(0);
    setTotalSlides(0);
    setIsLastSlide(false);
    setSlidePreviews([]);
    deckRef.current = null;
    stopPolling();
    setIsGenerating(false);
    setGenerateError("");
    setGenerateSuccess(false);
    setDeleteLoadingId(null);
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }
  }, [resolvedSlug, stopPolling]);

  useEffect(
    () => () => {
      stopPolling();
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    },
    [stopPolling]
  );

  const handleOpenAddModal = (index) => {
    setInsertionIndex(index);
    addModalHandlers.open();
  };

  const handleAddCodeSlide = async (newSlideData) => {
    setSaveMessage(null);
    try {
      const res = await fetch(`/api/materials/${resolvedSlug}/slides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSlideData),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Gagal menyimpan slide baru");
      }
      setSaveMessage({ type: "success", text: "Slide kode berhasil ditambahkan." });
      await loadMaterial();
    } catch (err) {
      setSaveMessage({ type: "error", text: err.message });
      throw err;
    }
  };

  const handleDeleteSlide = useCallback(
    async (slideId, index) => {
      if (!slideId || deleteLoadingId) return;
      const confirmed = typeof window !== "undefined" ? window.confirm("Hapus slide ini?") : true;
      if (!confirmed) return;

      setSaveMessage(null);
      setDeleteLoadingId(slideId);
      try {
        const res = await fetch(`/api/materials/${encodeURIComponent(resolvedSlug)}/slides`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slideId }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || "Gagal menghapus slide");
        }
        const updated = await loadMaterial({ silent: true });
        const remainingSlidesCount = updated?.slideRecords?.length ?? updated?.manualSlides?.length ?? 0;
        setCurrentSlide((prev) => {
          const target = typeof index === "number" ? index : prev;
          const newIndex = Math.min(Math.max(0, target - 1), Math.max(remainingSlidesCount - 1, 0));
          return newIndex;
        });
        setTotalSlides(remainingSlidesCount);
        setSaveMessage({ type: "success", text: "Slide berhasil dihapus." });
      } catch (err) {
        console.error("Delete slide error", err);
        setSaveMessage({ type: "error", text: err?.message || "Gagal menghapus slide" });
      } finally {
        setDeleteLoadingId(null);
      }
    },
    [deleteLoadingId, loadMaterial, resolvedSlug]
  );

  const handleOpenEditModal = useCallback(() => {
    setSaveMessage(null);
    editModalHandlers.open();
  }, [editModalHandlers]);

  const handleSaveMetadata = useCallback(async () => {
    if (!material) return;
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setSaveMessage({ type: "error", text: "Judul tidak boleh kosong." });
      return;
    }
    setEditLoading(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: resolvedSlug,
          title: trimmedTitle,
          description: editDescription,
          pdfUrl: material.pdfUrl ?? null,
          deckFile: material.deckFile ?? null,
          totalSlides: material.totalSlides ?? null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal memperbarui materi");
      }
      await loadMaterial({ silent: true });
      setSaveMessage({ type: "success", text: "Judul dan deskripsi berhasil diperbarui." });
      editModalHandlers.close();
    } catch (err) {
      console.error("Update materi error", err);
      setSaveMessage({ type: "error", text: err?.message || "Gagal memperbarui materi" });
    } finally {
      setEditLoading(false);
    }
  }, [editDescription, editTitle, loadMaterial, material, resolvedSlug, editModalHandlers]);

  const backHref = useMemo(() => {
    if (!resolvedWeekId) return "/auth/dosen-dashboard/course";
    return `/auth/dosen-dashboard/course/week/${encodeURIComponent(resolvedWeekId)}/kelola`;
  }, [resolvedWeekId]);

  const handleDownloadPdf = () => window.open(material?.pdfUrl, "_blank", "noopener,noreferrer");

  const handleDeckReady = (deck) => {
    deckRef.current = deck;
    const total = deck?.getTotalSlides?.() ?? 0;
    const indices = deck?.getIndices?.() ?? { h: 0 };
    const initialIndex = indices.h ?? 0;
    setTotalSlides(total);
    setCurrentSlide(initialIndex);
    setIsLastSlide(total > 0 && initialIndex >= total - 1);
  };

  const handleSlideChanged = (event) => {
    const total = deckRef.current?.getTotalSlides?.() ?? 0;
    const nextIndex = event?.indexh ?? 0;
    setCurrentSlide(nextIndex);
    setTotalSlides(total);
    setIsLastSlide(total > 0 && nextIndex >= total - 1);
  };

  const handlePrevSlide = () => deckRef.current?.prev?.();
  const handleNextSlide = () => deckRef.current?.next?.();
  const handleGoToSlide = (index) => deckRef.current?.slide?.(index);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowLeft") handlePrevSlide();
      if (e.key === "ArrowRight") handleNextSlide();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const progress = totalSlides > 0 ? ((currentSlide + 1) / totalSlides) * 100 : 0;

  if (loading)
    return (
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Center py="xl">
          <Loader color="teal" />
        </Center>
      </Container>
    );

  if (error)
    return (
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Stack gap="md">
          <Button component={Link} href={backHref} variant="subtle" size="sm" leftSection={<IconArrowLeft size={16} />}>
            Kembali
          </Button>
          <Alert icon={<IconInfoCircle size={18} />} color="red" variant="light">
            {error}
          </Alert>
        </Stack>
      </Container>
    );

  if (!material)
    return (
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Stack gap="md">
          <Button component={Link} href={backHref} variant="subtle" size="sm" leftSection={<IconArrowLeft size={16} />}>
            Kembali
          </Button>
          <Alert icon={<IconInfoCircle size={18} />} color="red" variant="light">
            Materi tidak ditemukan.
          </Alert>
        </Stack>
      </Container>
    );

  return (
    <Box w="100%" mih="100vh">
      <AddCodeSlideModal opened={addModalOpened} close={addModalHandlers.close} onSave={handleAddCodeSlide} materialSlug={resolvedSlug} insertionIndex={insertionIndex} />
      <Modal opened={editModalOpened} onClose={editModalHandlers.close} title="Edit Informasi Materi" centered>
        <Stack gap="md">
          <TextInput label="Judul" value={editTitle} onChange={(event) => setEditTitle(event.currentTarget.value)} required autoFocus />
          <Textarea label="Deskripsi" value={editDescription} onChange={(event) => setEditDescription(event.currentTarget.value)} minRows={4} autosize />
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={editModalHandlers.close} disabled={editLoading}>
              Batal
            </Button>
            <Button color="teal" onClick={handleSaveMetadata} loading={editLoading}>
              Simpan
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Stack gap="lg" w="100%">
          {saveMessage && (
            <Alert color={saveMessage.type === "success" ? "teal" : "red"} withCloseButton onClose={() => setSaveMessage(null)}>
              {saveMessage.text}
            </Alert>
          )}
          {generateError && (
            <Alert color="red" icon={<IconInfoCircle size={18} />} withCloseButton onClose={() => setGenerateError("")}>
              {generateError}
            </Alert>
          )}
          {generateSuccess && (
            <Alert color="teal" icon={<IconCheck size={18} />} withCloseButton onClose={() => setGenerateSuccess(false)}>
              Slide berhasil digenerate.
            </Alert>
          )}

          <Group justify="space-between" align="center" wrap="wrap">
            <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />}>
              Kembali ke kelola week
            </Button>
            <Group gap="sm" wrap="wrap">
              <Button
                color="teal"
                radius="xl"
                variant="filled"
                leftSection={isGenerating ? <Loader size="xs" color="white" /> : <IconSparkles size={16} />}
                onClick={handleGenerateSlides}
                disabled={isGenerating}
              >
                {isGenerating ? "Mengonversi..." : "Generate Slides"}
              </Button>
              {material.pdfUrl && (
                <Button variant="light" radius="xl" leftSection={<IconDownload size={16} />} onClick={handleDownloadPdf}>
                  {!isMobile && "Unduh PDF"}
                </Button>
              )}
              {totalSlides > 0 && (
                <Badge variant="light" color="gray">
                  Slide {Math.min(currentSlide + 1, totalSlides)} / {totalSlides}
                </Badge>
              )}
            </Group>
          </Group>

          <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
            <Box
              h={6}
              mb="md"
              style={{
                background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))",
                borderRadius: "var(--mantine-radius-sm)",
              }}
            />
            <Group align="flex-start" justify="space-between" gap="md" wrap="nowrap">
              <Group align="flex-start" gap="sm" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                <ThemeIcon variant="light" radius="xl" size="lg">
                  <IconPresentation size={18} />
                </ThemeIcon>
                <Stack gap={6} style={{ minWidth: 0 }}>
                  <Title order={2} fw={800} lh={1.2} style={{ wordBreak: "break-word" }}>
                    {material.title}
                  </Title>
                  {material.description && (
                    <Text c="dimmed" style={{ whiteSpace: "pre-wrap" }}>
                      {material.description}
                    </Text>
                  )}
                </Stack>
              </Group>
              <Button variant="light" size="xs" leftSection={<IconPencil size={14} />} onClick={handleOpenEditModal}>
                Edit
              </Button>
            </Group>
          </Paper>

          <Paper withBorder radius="lg" p={0} style={{ overflow: "hidden" }}>
            <Box
              px="md"
              pt="md"
              style={{
                background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))",
                height: 4,
              }}
            />
            <Box p={{ base: "sm", md: "md" }}>
              <Box
                style={{
                  position: "relative",
                  width: "100%",
                  aspectRatio: "16 / 9",
                  maxHeight: "80vh",
                  margin: "0 auto",
                }}
              >
                <RevealDeck key={material.slug + totalSlides} options={deckOptions} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} onReady={handleDeckReady} onSlideChanged={handleSlideChanged}>
                  {hasGeneratedSlides ? generatedSlideSections : <ManualSlides basePath={`/materials/${material.slug}`} deckFile={material.deckFile} slides={material.manualSlides || []} />}
                </RevealDeck>
                {isGenerating && !hasGeneratedSlides && (
                  <Box
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(0, 0, 0, 0.45)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      zIndex: 2,
                    }}
                  >
                    <Stack align="center" gap="xs">
                      <Loader color="white" size="sm" />
                      <Text c="white" size="sm" fw={500}>
                        Sedang mengonversi PDF...
                      </Text>
                    </Stack>
                  </Box>
                )}
              </Box>
            </Box>
          </Paper>

          <Paper withBorder radius="lg" p="md">
            {slidePreviews.length > 0 && (
              <SlidePreview
                slides={slidePreviews}
                activeIndex={currentSlide}
                onSlideClick={handleGoToSlide}
                onAddClick={handleOpenAddModal}
                onDeleteClick={handleDeleteSlide}
                deleteLoadingId={deleteLoadingId}
                isMobile={isMobile}
              />
            )}

            <Group justify="space-between" align="center" wrap="wrap" mt="md">
              <Group gap="sm">
                <Button variant="light" radius="xl" size="sm" leftSection={<IconChevronLeft size={14} />} onClick={handlePrevSlide} disabled={totalSlides <= 0 || currentSlide <= 0}>
                  Prev
                </Button>
                <Button color="teal" radius="xl" size="sm" rightSection={<IconChevronRight size={14} />} onClick={handleNextSlide} disabled={totalSlides <= 0 || isLastSlide}>
                  Next
                </Button>
              </Group>

              <Group gap="sm" align="center" style={{ flex: 1 }} justify="flex-end">
                <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                  {totalSlides > 0 ? `Slide ${Math.min(currentSlide + 1, totalSlides)} / ${totalSlides}` : "—"}
                </Text>
                <Progress value={progress} w={{ base: "100%", sm: 220, md: 300 }} color="teal" radius="xl" />
              </Group>
            </Group>
          </Paper>

          <Text size="xs" c="dimmed" ta="center">
            Tips: gunakan tombol ← → pada keyboard untuk berpindah slide.
          </Text>
        </Stack>
      </Container>
    </Box>
  );
}

