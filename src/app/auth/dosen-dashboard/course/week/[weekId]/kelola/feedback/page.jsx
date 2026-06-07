"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ActionIcon, Alert, Badge, Box, Button, Container, Group, Loader, Modal, Paper, Select, Stack, Table, Text, Textarea, TextInput, Title } from "@mantine/core";
import { IconArrowLeft, IconExternalLink, IconPlus, IconEdit, IconTrash, IconLink } from "@tabler/icons-react";

const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));

const defaultFormState = {
  week_id: "",
  title: "",
  url: "",
  description: "",
  class_name: "", // wajib (IT/DS)
  // is_active dihilangkan dari UI; create -> auto true
};

export default function KelolaFeedbackLinksPage({ params }) {
  const resolvedParams = use(params);
  const rawWeekParam = resolvedParams?.weekId ?? resolvedParams?.week ?? null;
  const weekKey = useMemo(() => decodeParam(rawWeekParam), [rawWeekParam]);

  const [links, setLinks] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [linksError, setLinksError] = useState(null);

  const [weeksOptions, setWeeksOptions] = useState([]);
  const [loadingWeeks, setLoadingWeeks] = useState(true);

  const [createForm, setCreateForm] = useState(defaultFormState);
  const [creating, setCreating] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState(defaultFormState);
  const [editingId, setEditingId] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [message, setMessage] = useState(null);

  const refreshLinks = async () => {
    try {
      setLoadingLinks(true);
      setLinksError(null);
      const res = await fetch("/api/week-feedback-links?include_inactive=true", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setLinks(Array.isArray(data?.links) ? data.links : []);
    } catch (error) {
      console.error("Failed to load feedback links:", error);
      setLinksError(error?.message || "Gagal memuat data link feedback.");
      setLinks([]);
    } finally {
      setLoadingLinks(false);
    }
  };

  useEffect(() => {
    refreshLinks();
  }, []);

  useEffect(() => {
    async function loadWeeks() {
      try {
        setLoadingWeeks(true);
        const res = await fetch("/api/weeks", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat daftar week");
        const data = await res.json();
        const weeks = Array.isArray(data?.weeks) ? data.weeks : [];
        const options = weeks.map((week) => ({
          value: String(week.id),
          label: `Week ${week.order ?? week.id} — ${week.title}`,
        }));
        setWeeksOptions(options);
      } catch (error) {
        console.error("Failed to load weeks:", error);
        setWeeksOptions([]);
      } finally {
        setLoadingWeeks(false);
      }
    }
    loadWeeks();
  }, []);

  const activeCount = useMemo(() => links.filter((link) => link.is_active).length, [links]);
  const inactiveCount = useMemo(() => links.length - activeCount, [links.length, activeCount]);

  const handleCreate = async () => {
    if (!createForm.week_id) {
      setMessage({ type: "error", text: "Pilih week terlebih dahulu." });
      return;
    }
    if (!createForm.class_name) {
      setMessage({ type: "error", text: "Pilih kelas (IT atau DS) terlebih dahulu." });
      return;
    }
    if (!createForm.title.trim() || !createForm.url.trim()) {
      setMessage({ type: "error", text: "Judul dan URL wajib diisi." });
      return;
    }

    try {
      setCreating(true);
      setMessage(null);
      const payload = {
        week_id: Number(createForm.week_id),
        title: createForm.title.trim(),
        url: createForm.url.trim(),
        description: createForm.description?.trim() || null,
        class_name: createForm.class_name?.trim(), // wajib
        is_active: true, // auto aktif saat create
      };

      const res = await fetch("/api/week-feedback-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || body?.message || "Gagal menambah link feedback.");
      }

      setCreateForm(defaultFormState);
      setMessage({ type: "success", text: "Link feedback berhasil ditambahkan (aktif)." });
      await refreshLinks();
    } catch (error) {
      setMessage({ type: "error", text: error?.message || "Terjadi kesalahan saat menambah link." });
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (link) => {
    setEditingId(link.id);
    setEditForm({
      week_id: String(link.week_id),
      title: link.title || "",
      url: link.url || "",
      description: link.description || "",
      class_name: link.class_name || "", // wajib saat simpan
    });
    setMessage(null);
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    if (!editForm.class_name) {
      setMessage({ type: "error", text: "Pilih kelas (IT atau DS) terlebih dahulu." });
      return;
    }
    if (!editForm.title.trim() || !editForm.url.trim()) {
      setMessage({ type: "error", text: "Judul dan URL tidak boleh kosong." });
      return;
    }

    try {
      setSavingEdit(true);
      // Tidak mengirim is_active: mengikuti nilai sebelumnya (UI dihilangkan)
      const payload = {
        title: editForm.title.trim(),
        url: editForm.url.trim(),
        description: editForm.description?.trim() ?? "",
        class_name: editForm.class_name?.trim(),
      };

      const res = await fetch(`/api/week-feedback-links/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || body?.message || "Gagal memperbarui link feedback.");
      }

      setEditModalOpen(false);
      setMessage({ type: "success", text: "Link feedback berhasil diperbarui." });
      await refreshLinks();
    } catch (error) {
      setMessage({ type: "error", text: error?.message || "Terjadi kesalahan saat memperbarui link." });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;

    try {
      setDeleting(true);
      const res = await fetch(`/api/week-feedback-links/${deletingId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || body?.message || "Gagal menghapus link feedback.");
      }

      setDeleteModalOpen(false);
      setMessage({ type: "success", text: "Link feedback berhasil dihapus." });
      await refreshLinks();
    } catch (error) {
      setMessage({ type: "error", text: error?.message || "Terjadi kesalahan saat menghapus link." });
    } finally {
      setDeleting(false);
      setDeletingId(null);
    }
  };

  return (
    <Container size="90rem" py="xl">
      {/* Modal Edit */}
      <Modal opened={editModalOpen} onClose={() => setEditModalOpen(false)} title="Ubah Link Feedback" centered>
        <Stack gap="md">
          <TextInput label="Judul" value={editForm.title} onChange={(e) => setEditForm((p) => ({ ...p, title: e.currentTarget.value }))} required />
          <TextInput label="URL" value={editForm.url} onChange={(e) => setEditForm((p) => ({ ...p, url: e.currentTarget.value }))} required />
          <Textarea label="Deskripsi" value={editForm.description} onChange={(e) => setEditForm((p) => ({ ...p, description: e.currentTarget.value }))} minRows={2} />

          {/* Dropdown kelas wajib: IT/DS */}
          <Select
            label="Kelas"
            placeholder="Pilih kelas"
            data={[
              { value: "IT", label: "IT" },
              { value: "DS", label: "DS" },
            ]}
            value={editForm.class_name || null}
            onChange={(value) => setEditForm((p) => ({ ...p, class_name: value || "" }))}
            required
            clearable={false}
            searchable={false}
          />

          <Group justify="flex-end" wrap="wrap">
            <Button variant="default" onClick={() => setEditModalOpen(false)}>
              Batal
            </Button>
            <Button color="teal" onClick={handleUpdate} loading={savingEdit}>
              Simpan
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Modal Delete */}
      <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Hapus Link Feedback" centered>
        <Stack gap="md">
          <Text>Apakah Anda yakin ingin menghapus link feedback ini?</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setDeleteModalOpen(false)} disabled={deleting}>
              Batal
            </Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>
              Hapus
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Header */}
      <Group justify="space-between" align="flex-start" mb="lg">
        <Stack gap={4}>
          <Title order={2} fw={800}>
            Kelola Link Feedback
          </Title>
          <Text c="dimmed">Tautan feedback ditampilkan ke mahasiswa berdasar week &amp; kelas.</Text>
        </Stack>
        <Button component={Link} href={`/auth/dosen-dashboard/course/week/${encodeURIComponent(weekKey || "")}/kelola`} variant="subtle" radius="xl" leftSection={<IconArrowLeft size={16} />}>
          Kembali ke Kelola Week
        </Button>
      </Group>

      {message ? (
        <Alert
          color={message.type === "success" ? "teal" : "red"}
          icon={<IconExternalLink size={0} />} // dummy icon size 0 agar tinggi konsisten, bisa ganti IconInfoCircle
          variant="light"
          mb="md"
        >
          {message.text}
        </Alert>
      ) : null}

      {/* Form Tambah */}
      <Paper withBorder radius="lg" p="lg" mb="xl">
        <Box h={6} mb="md" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
        <Stack gap="md">
          <Title order={4} m={0}>
            Tambah Link Baru
          </Title>

          {/* Grid responsive */}
          <Box>
            <div
              style={{
                display: "grid",
                gap: "12px",
                gridTemplateColumns: "repeat(12, 1fr)",
              }}
            >
              <div style={{ gridColumn: "span 3" }}>
                <Select
                  label="Week"
                  placeholder={loadingWeeks ? "Memuat week..." : "Pilih week"}
                  data={weeksOptions}
                  value={createForm.week_id}
                  onChange={(v) => setCreateForm((p) => ({ ...p, week_id: v || "" }))}
                  searchable
                  disabled={loadingWeeks}
                  required
                />
              </div>
              <div style={{ gridColumn: "span 2" }}>
                {/* Kelas wajib: IT/DS */}
                <Select
                  label="Kelas"
                  placeholder="Pilih kelas"
                  data={[
                    { value: "IT", label: "IT" },
                    { value: "DS", label: "DS" },
                  ]}
                  value={createForm.class_name || null}
                  onChange={(value) => setCreateForm((p) => ({ ...p, class_name: value || "" }))}
                  required
                  clearable={false}
                  searchable={false}
                />
              </div>
              <div style={{ gridColumn: "span 3" }}>
                <TextInput label="Judul" placeholder="Weekly Feedback Week X" value={createForm.title} onChange={(e) => setCreateForm((p) => ({ ...p, title: e.currentTarget.value }))} required />
              </div>
              <div style={{ gridColumn: "span 4" }}>
                <TextInput label="URL" placeholder="https://forms.gle/..." value={createForm.url} onChange={(e) => setCreateForm((p) => ({ ...p, url: e.currentTarget.value }))} required />
              </div>
            </div>

            {/* Responsif: stack saat ≤ 920px (termasuk 520px) */}
            <style jsx>{`
              @media (max-width: 920px) {
                div[style*="grid-template-columns"] {
                  grid-template-columns: 1fr;
                }
                div[style*="grid-template-columns"] > div {
                  grid-column: 1 / -1 !important;
                }
              }
            `}</style>
          </Box>

          <Textarea label="Deskripsi" placeholder="Catatan tentang link feedback" value={createForm.description} onChange={(e) => setCreateForm((p) => ({ ...p, description: e.currentTarget.value }))} minRows={2} />

          <Group justify="flex-end">
            <Button leftSection={<IconPlus size={16} />} onClick={handleCreate} loading={creating} radius="xl">
              Tambah Link
            </Button>
          </Group>
        </Stack>
      </Paper>

      {/* Tabel */}
      <Paper withBorder radius="lg" p="lg">
        <Box h={6} mb="md" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
        <Stack gap="md">
          <Group justify="space-between" align="center">
            <Stack gap={4}>
              <Title order={4} m={0}>
                Daftar Link Feedback
              </Title>
              <Text size="sm" c="dimmed">
                Total {links.length} link — {activeCount} aktif, {inactiveCount} tidak aktif.
              </Text>
            </Stack>
          </Group>

          {loadingLinks ? (
            <Group justify="center" py="xl">
              <Loader color="teal" />
            </Group>
          ) : linksError ? (
            <Alert color="red" variant="light">
              {linksError}
            </Alert>
          ) : links.length === 0 ? (
            <Alert color="gray" variant="light">
              Belum ada link feedback. Tambahkan link baru di atas.
            </Alert>
          ) : (
            <Box style={{ overflowX: "auto" }}>
              <Table striped highlightOnHover withTableBorder style={{ minWidth: 960 }}>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th style={{ width: "12%" }}>Week</Table.Th>
                    <Table.Th style={{ width: "15%" }}>Kelas</Table.Th>
                    <Table.Th>Judul</Table.Th>
                    <Table.Th style={{ width: "25%" }}>URL</Table.Th>
                    <Table.Th style={{ width: "10%" }}>Status</Table.Th>
                    <Table.Th style={{ width: "12%" }}>Aksi</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {links.map((link) => (
                    <Table.Tr key={link.id}>
                      <Table.Td>
                        <Stack gap={2}>
                          <Text fw={600}>Week {link.week?.order ?? link.week_id}</Text>
                          <Text size="xs" c="dimmed">
                            {link.week?.title || "Untitled"}
                          </Text>
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <Badge color="gray" variant="light">
                          {link.class_name ? link.class_name : "Semua"}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text fw={600}>{link.title}</Text>
                        {link.description ? (
                          <Text size="xs" c="dimmed" lineClamp={2}>
                            {link.description}
                          </Text>
                        ) : null}
                      </Table.Td>
                      <Table.Td>
                        <Group gap={4} wrap="nowrap">
                          <IconLink size={14} color="var(--mantine-color-gray-6)" />
                          <Text size="sm" lineClamp={1}>
                            {link.url}
                          </Text>
                          <ActionIcon component="a" href={link.url} target="_blank" rel="noopener noreferrer" variant="subtle" color="teal" title="Buka tautan">
                            <IconExternalLink size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Badge color={link.is_active ? "teal" : "gray"} variant={link.is_active ? "filled" : "outline"}>
                          {link.is_active ? "Aktif" : "Tidak Aktif"}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Group gap={4} justify="center" wrap="nowrap">
                          <ActionIcon variant="light" color="blue" onClick={() => openEditModal(link)} title="Ubah">
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="red"
                            onClick={() => {
                              setDeletingId(link.id);
                              setDeleteModalOpen(true);
                            }}
                            title="Hapus"
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Box>
          )}
        </Stack>
      </Paper>
    </Container>
  );
}
