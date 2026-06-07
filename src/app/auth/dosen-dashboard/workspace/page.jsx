"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Container, Title, Button, Card, Text, Group, Stack, Modal, Box, TextInput, Textarea, LoadingOverlay, ActionIcon, Alert, Grid, Select, Badge, Accordion } from "@mantine/core";
import { IconPlus, IconPencil, IconTrash, IconFolder, IconSearch, IconExternalLink, IconAlertTriangle, IconLock, IconX, IconEye } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useDebouncedValue } from "@mantine/hooks";

export default function WorkspaceDashboard() {
  const router = useRouter();
  const isReady = false;
  const trackInteraction = () => {};
  const trackWorkspaceCreated = () => {};
  const trackWorkspaceUpdated = () => {};
  const trackWorkspaceDeleted = () => {};
  const trackInputChange = () => {};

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

  // MODIFIED: Modal untuk konfirmasi buka project yang sudah disubmit
  const [readOnlyConfirmModal, setReadOnlyConfirmModal] = useState(false);
  const [selectedReadOnlyProject, setSelectedReadOnlyProject] = useState(null);

  const sortOptions = [
    { value: "updatedAt_desc", label: "Tanggal Diperbarui (Terbaru)" },
    { value: "updatedAt_asc", label: "Tanggal Diperbarui (Terlama)" },
    { value: "createdAt_desc", label: "Tanggal Dibuat (Terbaru)" },
    { value: "createdAt_asc", label: "Tanggal Dibuat (Terlama)" },
    { value: "title_asc", label: "Judul (A-Z)" },
    { value: "title_desc", label: "Judul (Z-A)" },
  ];

  // Function to check if project has submissions with enhanced debug and error handling
  const checkProjectSubmissionStatus = useCallback(async (projectId) => {
    try {
      const response = await fetch(`/api/workspaceProjects/${projectId}/submissions`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      console.log(`Response for ${projectId}:`, {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers),
      });
      if (response.ok) {
        const text = await response.text();
        console.log(`Raw data for ${projectId}:`, text);
        const data = text ? JSON.parse(text) : {};
        console.log(`Parsed data for ${projectId}:`, data);
        if (data.hasSubmissions === undefined) {
          console.warn(`Missing hasSubmissions for ${projectId}, defaulting to false`);
          return false;
        }
        return data.hasSubmissions;
      } else {
        console.warn(`Non-ok response for ${projectId}:`, response.status);
        return false;
      }
    } catch (error) {
      console.error(`Fetch error for ${projectId}:`, error.message);
      setError(`Gagal memeriksa status submission untuk ${projectId}: ${error.message}`);
      return false;
    }
  }, []);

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
      console.log("API response for projects:", payload);

      // API already provides `hasSubmissions` and workspaces (because include=workspaces)
      setProjects(payload.projects || []);
    } catch (err) {
      console.error("Load projects error:", err.message);
      setError(err.message);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [sortBy, debouncedSearchTerm, checkProjectSubmissionStatus]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Hook untuk melacak perubahan pada pencarian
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

  // MODIFIED: Handle edit - blokir jika sudah disubmit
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

  // MODIFIED: Handle opening project - jika sudah disubmit, tampilkan konfirmasi read-only
  const handleOpenProject = async (project, event) => {
    if (project.hasSubmissions) {
      setSelectedReadOnlyProject(project);
      setReadOnlyConfirmModal(true);
      if (isReady) trackInteraction(`workspace/${project.id}#readonly-prompt`, `Prompt untuk Buka Read-Only: ${project.title}`);
      return;
    }

    if (isReady) trackInteraction(`workspace/${project.id}`, `Buka Project Workspace Editor: ${project.title}`);

    const workspaceUrl = `/auth/dosen-dashboard/workspace/editor?projectId=${project.id}`;

    try {
      const response = await fetch(workspaceUrl, { method: "HEAD", cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Akses ditolak oleh server (Status: ${response.status})`);
      }

      if (event?.ctrlKey || event?.metaKey || event?.button === 1) {
        window.open(workspaceUrl, "_blank", "noopener,noreferrer");
      } else {
        router.push(workspaceUrl);
      }
    } catch (err) {
      console.error("Open project error:", err.message);
      setError(err.message);
    }
  };

  // NEW: Handle konfirmasi buka project dalam mode read-only
  const handleOpenReadOnly = (event) => {
    if (!selectedReadOnlyProject) return;

    const workspaceUrl = `/auth/dosen-dashboard/workspace/editor?projectId=${selectedReadOnlyProject.id}&readOnly=true`;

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
    if (isReady) trackInteraction(`workspace/${project.id}#delete-prompt`, `Buka Modal Hapus: ${project.title}`);
    setDeleteModalOpened(true);
  };

  const handleConfirmDelete = async () => {
    if (!activeProject) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/workspaceProjects/${activeProject.id}`, { method: "DELETE" });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Gagal menghapus project");
      }
      if (isReady) {
        const deletedData = { title: activeProject.title, description: activeProject.description || "" };
        trackWorkspaceDeleted(activeProject.id, activeProject.title, deletedData);
      }
      setDeleteModalOpened(false);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    if (activeProject && isReady) {
      trackInteraction(`workspace/${activeProject.id}#delete-cancel`, `Batal Hapus: ${activeProject.title}`);
    }
    setDeleteModalOpened(false);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      let response;
      if (modalMode === "create") {
        response = await fetch("/api/workspaceProjects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.trim(), description: description.trim() }),
        });
        if (!response.ok) throw new Error((await response.json()).error || "Gagal membuat project");
        const newProject = await response.json();
        if (isReady) {
          const createdData = { title: newProject.title, description: description.trim() };
          trackWorkspaceCreated(newProject.id, newProject.title, createdData);
        }
      } else if (activeProject) {
        const trimmedTitle = title.trim();
        const trimmedDescription = description.trim();
        response = await fetch(`/api/workspaceProjects/${activeProject.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: trimmedTitle, description: trimmedDescription }),
        });
        if (!response.ok) throw new Error((await response.json()).error || "Gagal memperbarui project");
        if (isReady) {
          const updatedData = { title: trimmedTitle, description: trimmedDescription };
          trackWorkspaceUpdated(activeProject.id, updatedData.title, updatedData);
        }
      }
      setModalOpened(false);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const debounceTimeout = useRef(null);
  const handleInputChange = (field, value, label) => {
    if (field === "title") setTitle(value);
    if (field === "description") setDescription(value);
    clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      if (isReady) {
        const projectId = activeProject ? activeProject.id : "new-project";
        trackInputChange(`workspace/${projectId}#${field}`, `Input: ${label}`, value);
      }
    }, 750);
  };

  const handleCloseModal = () => {
    setModalOpened(false);
    if (isReady) {
      const id = modalMode === "create" ? "workspace#modal-create" : `workspace/${activeProject?.id}#modal-edit`;
      trackInteraction(id, "Tutup Modal (Tombol X / Batal)");
    }
  };

  return (
    <Container size="lg" py="xl">
      <LoadingOverlay visible={loading} />
      <Group justify="space-between" align="center" mb="xl">
        <Title order={2}>Workspace Projects</Title>
        <Button leftSection={<IconPlus size={16} />} onClick={openCreateModal}>
          Buat Project
        </Button>
      </Group>

      <Group mb="xl" grow>
        <TextInput placeholder="Cari berdasarkan judul project..." leftSection={<IconSearch size={16} />} value={searchTerm} onChange={(event) => setSearchTerm(event.currentTarget.value)} />
        <Select
          value={sortBy}
          onChange={(_value) => {
            const newSortBy = _value || "updatedAt_desc";
            setSortBy(newSortBy);
            if (isReady) {
              const selectedOption = sortOptions.find((opt) => opt.value === newSortBy);
              trackInteraction("workspace#sort-select", `User sorted by: ${selectedOption?.label || newSortBy}`);
            }
          }}
          data={sortOptions}
        />
      </Group>

      {error && (
        <Alert color="red" mb="lg" title="Error" withCloseButton onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {!loading && !projects.length && !error && (
        <Card withBorder>
          <Text c="dimmed" ta="center">
            {!searchTerm ? "Belum ada project. Mulai dengan membuat project baru." : `Tidak ada project yang cocok dengan pencarian "${searchTerm}".`}
          </Text>
        </Card>
      )}

      {/* Group projects by week (try to parse "Soal <n>"), render as Accordion to reduce scrolling */}
      <Accordion multiple variant="separated" chevronPosition="left">
        {Object.entries(
          projects.reduce((acc, p) => {
            const match = (p.title || "").match(/Soal\s*[:\-]?\s*(\d+)/i);
            const weekKey = match ? `Minggu ${match[1]}` : "Lainnya";
            if (!acc[weekKey]) acc[weekKey] = [];
            acc[weekKey].push(p);
            return acc;
          }, {})
        ).map(([week, items]) => (
          <Accordion.Item value={week} key={week}>
            <Accordion.Control>
              <Group position="apart" style={{ width: "100%" }}>
                <Text fw={700}>{week}</Text>
                <Badge>{items.length}</Badge>
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Stack spacing="sm">
                {items.map((project) => {
                  const workspace = (project.workspaces && project.workspaces[0]) || null;
                  const status = project.hasSubmissions ? "Dikumpulkan" : (workspace && workspace.visibility === "PRIVATE") ? "Terkunci" : "Belum Dikumpulkan";
                  const statusColor = status === "Dikumpulkan" ? "green" : status === "Terkunci" ? "gray" : "blue";
                  return (
                    <Card key={project.id} withBorder radius="md" p="sm" style={{ cursor: "pointer" }} onClick={(e) => handleOpenProject(project, e)}>
                      <Group position="apart" align="center">
                        <Group align="center">
                          <IconFolder size={22} color={project.hasSubmissions ? "#fa5252" : "teal"} />
                          <Box style={{ minWidth: 0 }}>
                            <Text fw={600} lineClamp={1}>{project.title}</Text>
                            <Text size="xs" c="dimmed">{project.description}</Text>
                          </Box>
                        </Group>
                        <Group>
                          <Badge color={statusColor}>{status}</Badge>
                          <ActionIcon variant="light" color="red" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(project); }}>
                            <IconTrash size={14} />
                          </ActionIcon>
                        </Group>
                      </Group>
                    </Card>
                  );
                })}
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>

      {/* Modal Create/Edit Project */}
      <Modal opened={modalOpened} onClose={handleCloseModal} title={modalMode === "create" ? "Buat Project Baru" : "Edit Project"} centered>
        <Stack gap="md">
          <TextInput label="Nama Project" placeholder="Misal: Proyek Analisis Data OOP" value={title} onChange={(e) => handleInputChange("title", e.currentTarget.value, "Nama Project")} required />
          <Textarea label="Deskripsi" placeholder="Catatan singkat tentang project ini..." value={description} onChange={(e) => handleInputChange("description", e.currentTarget.value, "Deskripsi")} minRows={3} autosize />
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleCloseModal}>
              Batal
            </Button>
            <Button onClick={handleSubmit} loading={saving}>
              {modalMode === "create" ? "Simpan" : "Perbarui"}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal Konfirmasi Delete */}
      <Modal opened={deleteModalOpened} onClose={handleCancelDelete} title="Konfirmasi Hapus Project" centered>
        <Stack>
          <Text>Anda yakin ingin menghapus project **"{activeProject?.title}"**? Tindakan ini tidak dapat dibatalkan.</Text>
          <Group justify="flex-end" mt="md">
            <Button variant="default" onClick={handleCancelDelete}>
              Batal
            </Button>
            <Button color="red" onClick={handleConfirmDelete} loading={isDeleting}>
              Hapus Project
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* NEW: Modal Konfirmasi Read-Only */}
      <Modal opened={readOnlyConfirmModal} onClose={() => setReadOnlyConfirmModal(false)} title="Buka Project dalam Mode Read-Only" centered size="md">
        <Stack gap="md">
          <Alert color="orange" icon={<IconEye />}>
            <Text fw={600} mb="sm">
              Project "{selectedReadOnlyProject?.title}" sudah disubmit
            </Text>
            <Text size="sm">
              Anda akan membuka project ini dalam <strong>mode Read-Only (hanya lihat)</strong>. Semua fitur editing akan dinonaktifkan untuk menjaga integritas submission.
            </Text>
          </Alert>

          <Box>
            <Text size="sm" fw={500} mb="xs">
              Dalam mode Read-Only, Anda dapat:
            </Text>
            <Stack gap={4}>
              <Text size="sm">✓ Melihat semua file dan kode</Text>
              <Text size="sm">✓ Membaca dokumentasi</Text>
              <Text size="sm">✓ Mereview hasil kerja</Text>
            </Stack>
          </Box>

          <Box>
            <Text size="sm" fw={500} mb="xs" c="red">
              Anda TIDAK dapat:
            </Text>
            <Stack gap={4}>
              <Text size="sm">✗ Mengedit atau mengubah file</Text>
              <Text size="sm">✗ Menambah atau menghapus file</Text>
              <Text size="sm">✗ Menyimpan perubahan apapun</Text>
            </Stack>
          </Box>

          <Alert color="blue" variant="light">
            <Text size="sm">
              <strong>Catatan:</strong> Jika Anda perlu melakukan perubahan mendesak, silakan hubungi dosen atau asisten pengajar.
            </Text>
          </Alert>

          <Group justify="flex-end" mt="lg" gap="sm">
            <Button
              variant="default"
              onClick={() => {
                setReadOnlyConfirmModal(false);
                if (isReady) trackInteraction(`workspace/${selectedReadOnlyProject?.id}#cancel-readonly`, "Batal Buka Read-Only");
              }}
            >
              Batal
            </Button>
            <Button
              leftSection={<IconEye size={16} />}
              onClick={handleOpenReadOnly}
              color="orange"
            >
              Buka Read-Only
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Info Box untuk behavior navigasi */}
      <Box mt="xl" p="md" style={{ backgroundColor: "#f8f9fa", borderRadius: "8px", border: "1px solid #e9ecef" }}>
        <Group gap="sm">
          <IconFolder size={20} color="teal" />
          <Box>
            <Text size="sm" fw={500}>
              Tips Navigasi Workspace
            </Text>
            <Text size="xs" c="dimmed">
              Klik project untuk membuka workspace. Gunakan Ctrl+Click (Windows) atau Cmd+Click (Mac) untuk membuka di tab baru. Project yang sudah disubmit akan terbuka dalam mode Read-Only.
            </Text>
          </Box>
        </Group>
      </Box>
    </Container>
  );
}
