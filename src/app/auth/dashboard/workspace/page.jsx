"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Container, Title, Button, Card, Text, Group, Stack, Modal, Box, TextInput, Textarea, LoadingOverlay, ActionIcon, Alert, SimpleGrid, Select, Badge, Divider } from "@mantine/core";
import { IconPlus, IconPencil, IconTrash, IconFolder, IconSearch, IconExternalLink, IconAlertTriangle, IconLock, IconX, IconEye, IconCalendar, IconBook, IconArrowLeft } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { useDebouncedValue } from "@mantine/hooks";

export default function WorkspaceDashboard() {
  const router = useRouter();
  const { isReady, trackInteraction, trackWorkspaceCreated, trackWorkspaceUpdated, trackWorkspaceDeleted, trackInputChange } = useXapiTracking();

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt_desc");
  const [debouncedSearchTerm] = useDebouncedValue(searchTerm, 500);

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpened, setModalOpened] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [activeProject, setActiveProject] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteModalOpened, setDeleteModalOpened] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [readOnlyConfirmModal, setReadOnlyConfirmModal] = useState(false);
  const [selectedReadOnlyProject, setSelectedReadOnlyProject] = useState(null);
  const [questionIdFromQuery, setQuestionIdFromQuery] = useState(null);
  const [selectedWeek, setSelectedWeek] = useState(null);

  const selectWeek = (week) => {
    setSelectedWeek(week);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (week) {
        url.searchParams.set("week", week);
      } else {
        url.searchParams.delete("week");
      }
      window.history.pushState({}, "", url.toString());
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const weekParam = url.searchParams.get("week");
    if (weekParam) {
      setSelectedWeek(weekParam);
    }

    const handlePopState = () => {
      const currentUrl = new URL(window.location.href);
      setSelectedWeek(currentUrl.searchParams.get("week"));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const sortOptions = [
    { value: "updatedAt_desc", label: "Tanggal Diperbarui (Terbaru)" },
    { value: "updatedAt_asc", label: "Tanggal Diperbarui (Terlama)" },
    { value: "createdAt_desc", label: "Tanggal Dibuat (Terbaru)" },
    { value: "createdAt_asc", label: "Tanggal Dibuat (Terlama)" },
    { value: "title_asc", label: "Judul (A-Z)" },
    { value: "title_desc", label: "Judul (Z-A)" },
  ];

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ scope: "own", sortBy: sortBy, include: "workspaces" });
    if (debouncedSearchTerm) params.append("search", debouncedSearchTerm);

    try {
      const response = await fetch(`/api/workspaceProjects?${params.toString()}`, { cache: "no-store" });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `Gagal memuat project workspace (Status: ${response.status})`);
      }
      const payload = await response.json();
      setProjects(payload.projects || []);
    } catch (err) {
      console.error("Load projects error:", err.message);
      setError(err.message);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [sortBy, debouncedSearchTerm]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const newTitle = url.searchParams.get("newTitle");
    const newDesc = url.searchParams.get("newDesc");
    const qId = url.searchParams.get("questionId");

    if (newTitle) {
      setModalMode("create");
      setTitle(newTitle);
      if (newDesc) setDescription(newDesc);
      if (qId) setQuestionIdFromQuery(qId);
      setModalOpened(true);

      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete("newTitle");
      newUrl.searchParams.delete("newDesc");
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (isReady && debouncedSearchTerm.trim()) {
      trackInteraction("workspace#search-input", `User searched for: '${debouncedSearchTerm}'`);
    }
  }, [debouncedSearchTerm, isReady, trackInteraction]);

  const openCreateModal = () => {
    setModalMode("create");
    setActiveProject(null);
    setTitle("");
    setDescription("");
    setModalOpened(true);
    if (isReady) trackInteraction("workspace#modal-create", "Buka Modal: Buat Project");
  };

  const openEditModal = (project) => {
    if (project.hasSubmissions) {
      if (isReady) trackInteraction(`workspace/${project.id}#blocked-edit`, `Coba Edit Project yang Sudah Disubmit: ${project.title}`);
      return;
    }
    setModalMode("edit");
    setActiveProject(project);
    setTitle(project.title || "");
    setDescription(project.description || "");
    setModalOpened(true);
    if (isReady) trackInteraction(`workspace/${project.id}#modal-edit`, `Buka Modal: Edit Project (${project.title})`);
  };

  const handleOpenProject = async (project, event) => {
    if (project.hasSubmissions) {
      setSelectedReadOnlyProject(project);
      setReadOnlyConfirmModal(true);
      if (isReady) trackInteraction(`workspace/${project.id}#readonly-prompt`, `Prompt untuk Buka Read-Only: ${project.title}`);
      return;
    }
    if (isReady) trackInteraction(`workspace/${project.id}`, `Buka Project Workspace Editor: ${project.title}`);
    const workspaceUrl = `/auth/dashboard/workspace/editor?projectId=${project.id}`;
    try {
      const response = await fetch(workspaceUrl, { method: "HEAD", cache: "no-store" });
      if (!response.ok) throw new Error(`Akses ditolak (Status: ${response.status})`);
      if (event?.ctrlKey || event?.metaKey || event?.button === 1) {
        window.open(workspaceUrl, "_blank", "noopener,noreferrer");
      } else {
        router.push(workspaceUrl);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenReadOnly = (event) => {
    if (!selectedReadOnlyProject) return;
    const workspaceUrl = `/auth/dashboard/workspace/editor?projectId=${selectedReadOnlyProject.id}&readOnly=true`;
    if (isReady) trackInteraction(`workspace/${selectedReadOnlyProject.id}#open-readonly`, `Buka Project Read-Only: ${selectedReadOnlyProject.title}`);
    if (event?.ctrlKey || event?.metaKey) {
      window.open(workspaceUrl, "_blank", "noopener,noreferrer");
    } else {
      router.push(workspaceUrl);
    }
    setReadOnlyConfirmModal(false);
  };

  const handleDelete = (project) => {
    setActiveProject(project);
    setDeleteModalOpened(true);
  };

  const handleConfirmDelete = async () => {
    if (!activeProject) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/workspaceProjects/${activeProject.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Gagal menghapus project");
      setDeleteModalOpened(false);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      let response;
      if (modalMode === "create") {
        response = await fetch("/api/workspaceProjects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.trim(), description: description.trim(), questionId: questionIdFromQuery }),
        });
        if (!response.ok) throw new Error("Gagal membuat project");
        const newProject = await response.json();
        router.push(`/auth/dashboard/workspace/editor?projectId=${newProject.id}`);
        return;
      } else if (activeProject) {
        response = await fetch(`/api/workspaceProjects/${activeProject.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.trim(), description: description.trim() }),
        });
        if (!response.ok) throw new Error("Gagal memperbarui project");
      }
      setModalOpened(false);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const groupedProjects = projects.reduce((acc, p) => {
    const weekTitle = p.taskInfo?.taskTitle || (p.title || "").match(/(?:Minggu|Week)\s*(\d+)/i)?.[0] || "Lainnya";
    if (!acc[weekTitle]) {
      acc[weekTitle] = [];
    }
    acc[weekTitle].push(p);
    return acc;
  }, {});

  const selectedWeekItems = groupedProjects[selectedWeek] || [];
  const selectedWeekCompletedCount = selectedWeekItems.filter(p => p.hasSubmissions).length;
  const selectedWeekTotalCount = selectedWeekItems.length;

  return (
    <Box
      style={{
        minHeight: "100vh",
        backgroundColor: "#f8f9fa",
        paddingTop: "40px",
        paddingBottom: "40px"
      }}
    >
      <Container size="lg">
        <LoadingOverlay visible={loading} />

        {selectedWeek === null ? (
          // ==================== TOPICS/WEEKS MAIN VIEW ====================
          <>
            {/* Header Section */}
            <Group justify="space-between" align="flex-end" mb="xl">
              <Stack gap={0}>
                <Title order={1} fw={900} style={{ color: "#0f172a", letterSpacing: "-0.03em", fontSize: "2.5rem" }}>
                  Workspace <Text span inherit variant="gradient" gradient={{ from: 'blue', to: 'cyan' }}>Projects</Text>
                </Title>
                <Text size="md" c="dimmed" fw={500}>Kelola dan kerjakan proyek coding Anda di sini</Text>
              </Stack>
              <Button
                leftSection={<IconPlus size={20} />}
                onClick={openCreateModal}
                variant="gradient"
                gradient={{ from: 'blue', to: 'cyan' }}
                radius="xl"
                size="md"
                px="xl"
                style={{ boxShadow: "0 10px 20px -5px rgba(34, 139, 230, 0.4)" }}
              >
                Buat Project Baru
              </Button>
            </Group>

            {/* Filters Section */}
            <Card withBorder shadow="sm" radius="lg" p="md" mb="xl" style={{ backgroundColor: "rgba(255, 255, 255, 0.7)", backdropFilter: "blur(10px)" }}>
              <Group gap="md">
                <TextInput
                  placeholder="Cari berdasarkan judul project..."
                  leftSection={<IconSearch size={18} />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.currentTarget.value)}
                  style={{ flex: 1 }}
                  radius="md"
                  size="md"
                  variant="filled"
                />
                <Select
                  value={sortBy}
                  radius="md"
                  size="md"
                  data={sortOptions}
                  variant="filled"
                  style={{ width: 260 }}
                  onChange={setSortBy}
                />
              </Group>
            </Card>

            {error && <Alert color="red" mb="lg" title="Error" withCloseButton onClose={() => setError("")}>{error}</Alert>}

            {/* Topics Grid */}
            {Object.keys(groupedProjects).length === 0 ? (
              <Card withBorder p="xl" radius="lg" style={{ textAlign: 'center', backgroundColor: '#ffffff' }}>
                <Stack align="center" gap="sm">
                  <IconFolder size={48} color="#94a3b8" />
                  <Text fw={700} size="lg">Belum Ada Workspace</Text>
                  <Text size="sm" c="dimmed">Silakan buat project baru dengan menekan tombol di kanan atas.</Text>
                </Stack>
              </Card>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
                {Object.entries(groupedProjects).map(([weekTitle, items]) => {
                  const completedCount = items.filter(p => p.hasSubmissions).length;
                  const totalCount = items.length;
                  const completionPct = Math.min(100, Math.round((completedCount / 10) * 100));

                  return (
                    <Card
                      key={weekTitle}
                      radius="xl"
                      shadow="sm"
                      withBorder
                      padding="xl"
                      style={{
                        cursor: 'pointer',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        border: '1px solid #e2edf8',
                        background: 'linear-gradient(135deg, #f5f9ff 0%, #f2fcf8 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '220px',
                      }}
                      onClick={() => selectWeek(weekTitle)}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-6px)';
                        e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(34, 139, 230, 0.04), 0 10px 10px -5px rgba(18, 184, 134, 0.02)';
                        e.currentTarget.style.borderColor = '#a5cbf7';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.01), 0 2px 4px -1px rgba(0,0,0,0.005)';
                        e.currentTarget.style.borderColor = '#e2edf8';
                      }}
                    >
                      <Stack gap="md" style={{ flex: 1 }}>
                        <Group justify="space-between" align="center">
                          <Box
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: 12,
                              background: 'linear-gradient(135deg, #dbeafe 0%, #c3fae8 100%)',
                              display: 'grid',
                              placeItems: 'center',
                              color: '#1c7ed6',
                            }}
                          >
                            <IconBook size={22} />
                          </Box>
                          <Badge
                            color={completionPct === 100 ? "green" : "blue"}
                            variant="light"
                            size="md"
                            radius="md"
                            style={{ fontWeight: 700, padding: '4px 10px' }}
                          >
                            {weekTitle === "Lainnya" ? "Latihan Mandiri" : completionPct === 100 ? "✓ Selesai" : `${completionPct}% Selesai`}
                          </Badge>
                        </Group>

                        <Box>
                          <Title order={3} fw={800} style={{ color: '#0f172a', fontSize: '1.25rem', letterSpacing: '-0.02em' }}>
                            {weekTitle}
                          </Title>
                          <Text size="sm" c="dimmed" mt={4}>
                            {totalCount} Workspace item{totalCount !== 1 ? 's' : ''}
                          </Text>
                        </Box>
                      </Stack>

                      {weekTitle !== "Lainnya" && (
                      <Box mt="xl">
                        <Group justify="space-between" mb={6}>
                          <Text size="xs" fw={700} c="dimmed">PROGRESS PENGERJAAN</Text>
                          <Text size="xs" fw={800} c="blue">{completedCount} / 10 Soal</Text>
                        </Group>
                        <Box style={{ height: 8, width: '100%', backgroundColor: 'rgba(255, 255, 255, 0.7)', borderRadius: 999, overflow: 'hidden' }}>
                          <Box
                            style={{
                              height: '100%',
                              width: `${completionPct}%`,
                              background: 'linear-gradient(90deg, #228be6 0%, #12b886 100%)',
                              borderRadius: 999,
                              transition: 'width 0.8s ease'
                            }}
                          />
                        </Box>
                        <Group justify="flex-end" mt="md" gap={4}>
                          <Text size="xs" fw={700} c="blue">Lihat Detail</Text>
                          <IconExternalLink size={14} color="#228be6" />
                        </Group>
                      </Box>
                    )}

                    {weekTitle === "Lainnya" && (
                      <Group justify="flex-end" mt="md" gap={4}>
                        <Text size="xs" fw={700} c="blue">Lihat Detail</Text>
                        <IconExternalLink size={14} color="#228be6" />
                      </Group>
                    )}
                    </Card>
                  );
                })}
              </SimpleGrid>
            )}
          </>
        ) : (
          // ==================== SELECTED WEEK DETAIL VIEW ====================
          <>
            {/* Breadcrumbs & Back Action */}
            <Stack gap="xs" mb="lg">
              <Group gap="xs">
                <Text size="sm" c="dimmed" style={{ cursor: 'pointer' }} onClick={() => selectWeek(null)}>Workspace</Text>
                <Text size="sm" c="dimmed">/</Text>
                <Text size="sm" fw={600} c="blue">{selectedWeek}</Text>
              </Group>
              <Group justify="space-between" align="center">
                <Group gap="md">
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="lg"
                    radius="xl"
                    onClick={() => selectWeek(null)}
                    style={{ border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}
                  >
                    <IconArrowLeft size={18} />
                  </ActionIcon>
                  <Stack gap={0}>
                    <Title order={2} fw={900} style={{ color: "#0f172a", letterSpacing: "-0.03em" }}>
                      {selectedWeek}
                    </Title>
                    <Text size="sm" c="dimmed">Daftar soal dan tugas coding yang telah Anda kerjakan</Text>
                  </Stack>
                </Group>

                {selectedWeek !== "Lainnya" && (
                  <Card withBorder radius="md" p="xs" style={{ minWidth: 120, textAlign: 'center', backgroundColor: '#f8fafc' }}>
                    <Text size="xs" c="dimmed" fw={700}>SELESAI</Text>
                    <Text size="lg" fw={900} c="green">{selectedWeekCompletedCount} / 10</Text>
                  </Card>
                )}
              </Group>
            </Stack>

            {/* Filters Section */}
            <Card withBorder shadow="sm" radius="lg" p="md" mb="xl" style={{ backgroundColor: "rgba(255, 255, 255, 0.7)", backdropFilter: "blur(10px)" }}>
              <Group gap="md">
                <TextInput
                  placeholder="Cari project di topik ini..."
                  leftSection={<IconSearch size={18} />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.currentTarget.value)}
                  style={{ flex: 1 }}
                  radius="md"
                  size="md"
                  variant="filled"
                />
                <Select
                  value={sortBy}
                  radius="md"
                  size="md"
                  data={sortOptions}
                  variant="filled"
                  style={{ width: 260 }}
                  onChange={setSortBy}
                />
              </Group>
            </Card>

            {error && <Alert color="red" mb="lg" title="Error" withCloseButton onClose={() => setError("")}>{error}</Alert>}

            {/* Workspaces Grid */}
            {selectedWeekItems.length === 0 ? (
              <Card withBorder p="xl" radius="lg" style={{ textAlign: 'center', backgroundColor: '#ffffff' }}>
                <Stack align="center" gap="sm">
                  <IconFolder size={48} color="#94a3b8" />
                  <Text fw={700} size="lg">Tidak Ada Project</Text>
                  <Text size="sm" c="dimmed">Topik ini belum memiliki project atau tidak ada yang cocok dengan pencarian Anda.</Text>
                </Stack>
              </Card>
            ) : (
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
                {selectedWeekItems.map((project, idx) => {
                  const status = project.hasSubmissions ? "Terkunci" : (project.taskInfo ? "Belum Dikumpulkan" : "Latihan Mandiri");
                  const statusColor = project.hasSubmissions ? "red" : status === "Latihan Mandiri" ? "gray" : "blue";
                  const itemNum = idx + 1;

                  return (
                    <Card
                      key={project.id}
                      radius="xl"
                      shadow="sm"
                      withBorder
                      p="lg"
                      style={{
                        cursor: 'pointer',
                        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                        borderColor: '#e2e8f0',
                        backgroundColor: project.hasSubmissions ? 'rgba(220, 38, 38, 0.01)' : '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '140px',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 12px 20px -5px rgba(0,0,0,0.05)';
                        e.currentTarget.style.borderColor = project.hasSubmissions ? '#ff8787' : '#74c0fc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.01)';
                        e.currentTarget.style.borderColor = '#e2e8f0';
                      }}
                      onClick={(e) => handleOpenProject(project, e)}
                    >
                      <Stack gap="md" style={{ flex: 1 }}>
                        <Group justify="space-between" align="flex-start" wrap="nowrap">
                          <Group gap="sm" style={{ flex: 1, minWidth: 0 }}>
                            <Box
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 10,
                                backgroundColor: project.hasSubmissions ? 'rgba(239, 68, 68, 0.1)' : 'rgba(37, 99, 235, 0.1)',
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: 14,
                                fontWeight: 800,
                                color: project.hasSubmissions ? '#ef4444' : '#2563eb',
                                flexShrink: 0,
                              }}
                            >
                              {itemNum}
                            </Box>
                            <Box style={{ minWidth: 0 }}>
                              <Text fw={700} size="md" style={{ color: '#1e293b' }} lineClamp={1}>
                                {project.title}
                              </Text>
                              {project.description ? (
                                <Text size="xs" c="dimmed" lineClamp={1} mt={2}>
                                  {project.description}
                                </Text>
                              ) : (
                                <Text size="xs" c="dimmed" fs="italic" mt={2}>
                                  Belum ada deskripsi project.
                                </Text>
                              )}
                            </Box>
                          </Group>

                          <Badge
                            size="sm"
                            color={statusColor}
                            variant={project.hasSubmissions ? "filled" : "light"}
                            radius="md"
                            style={{ flexShrink: 0 }}
                          >
                            {status}
                          </Badge>
                        </Group>

                        <Group gap="lg" mt="xs">
                          {project.taskInfo?.deadline && (
                            <Group gap={6}>
                              <IconCalendar size={14} color="#64748b" />
                              <Text size="xs" c="dimmed" fw={600}>
                                Deadline: {new Date(project.taskInfo.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                              </Text>
                            </Group>
                          )}
                        </Group>
                      </Stack>

                      <Divider my="md" style={{ borderStyle: 'dashed' }} />

                      <Group justify="space-between" align="center">
                        <Text size="xs" c="dimmed">
                          Diperbarui: {new Date(project.updatedAt || project.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                        </Text>

                        <Group gap="xs" onClick={(e) => e.stopPropagation()}>
                          {!project.hasSubmissions && (
                            <>
                              <ActionIcon
                                variant="light"
                                color="blue"
                                size="sm"
                                radius="md"
                                title="Edit Nama/Deskripsi"
                                onClick={() => openEditModal(project)}
                              >
                                <IconPencil size={14} />
                              </ActionIcon>
                              <ActionIcon
                                variant="light"
                                color="red"
                                size="sm"
                                radius="md"
                                title="Hapus Project"
                                onClick={() => handleDelete(project)}
                              >
                                <IconTrash size={14} />
                              </ActionIcon>
                            </>
                          )}
                          <Button
                            size="xs"
                            radius="md"
                            variant={project.hasSubmissions ? "outline" : "filled"}
                            color={project.hasSubmissions ? "orange" : "blue"}
                            rightSection={<IconExternalLink size={12} />}
                            onClick={(e) => handleOpenProject(project, e)}
                          >
                            {project.hasSubmissions ? "Buka Read-Only" : "Buka Editor"}
                          </Button>
                        </Group>
                      </Group>
                    </Card>
                  );
                })}
              </SimpleGrid>
            )}
          </>
        )}

        {/* Tips Footer */}
        <Box mt="3rem" p="lg" style={{ background: "rgba(255, 255, 255, 0.4)", borderRadius: "1.5rem", border: "1px dashed #cbd5e1" }}>
          <Group gap="md">
            <IconFolder size={24} color="#64748b" />
            <Box style={{ flex: 1 }}>
              <Text size="sm" fw={700} c="slate.8">Tips Navigasi Workspace</Text>
              <Text size="xs" c="dimmed">Klik project untuk membuka editor. Project yang sudah disubmit akan berada dalam mode Read-Only.</Text>
            </Box>
          </Group>
        </Box>

        {/* Modals */}
        <Modal opened={modalOpened} onClose={() => setModalOpened(false)} title={<Text fw={700}>{modalMode === "create" ? "Buat Project Baru" : "Edit Project"}</Text>} centered radius="lg">
          <Stack gap="md">
            <TextInput label="Nama Project" placeholder="Misal: Proyek Analisis Data OOP" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required radius="md" />
            <Textarea label="Deskripsi" placeholder="Catatan singkat..." value={description} onChange={(e) => setDescription(e.currentTarget.value)} minRows={3} autosize radius="md" />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setModalOpened(false)} radius="md">Batal</Button>
              <Button onClick={handleSubmit} loading={saving} radius="md" variant="gradient" gradient={{ from: 'blue', to: 'cyan' }}>{modalMode === "create" ? "Simpan" : "Perbarui"}</Button>
            </Group>
          </Stack>
        </Modal>

        <Modal opened={deleteModalOpened} onClose={() => setDeleteModalOpened(false)} title={<Text fw={700} c="red">Hapus Project</Text>} centered radius="lg">
          <Stack>
            <Text size="sm">Apakah Anda yakin ingin menghapus project **"{activeProject?.title}"**?</Text>
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setDeleteModalOpened(false)}>Batal</Button>
              <Button color="red" onClick={handleConfirmDelete} loading={isDeleting}>Hapus</Button>
            </Group>
          </Stack>
        </Modal>

        <Modal opened={readOnlyConfirmModal} onClose={() => setReadOnlyConfirmModal(false)} title="Mode Read-Only" centered radius="lg">
          <Stack gap="md">
            <Alert color="orange" icon={<IconEye />}>Project "{selectedReadOnlyProject?.title}" sudah disubmit dan sekarang dalam mode baca saja.</Alert>
            <Button fullWidth onClick={handleOpenReadOnly} color="orange" leftSection={<IconEye size={18} />}>Buka Read-Only</Button>
          </Stack>
        </Modal>
      </Container>
    </Box>
  );
}