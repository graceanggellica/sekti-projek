"use client";

import { Container, Title, Text, Grid, Card, Group, Button, SimpleGrid, Badge, Skeleton, Paper, ThemeIcon, Box, Modal, Alert, Stack } from "@mantine/core";
import { IconPlus, IconCalendar, IconCalendarWeek, IconChevronRight, IconTrash } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function DosenCoursesPage() {
  const [weeks, setWeeks] = useState([]); // <-- tanpa <any[]>
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function loadWeeks() {
    try {
      setLoading(true);
      const res = await fetch("/api/weeks", { cache: "no-store" });
      const j = await res.json();
      setWeeks(Array.isArray(j?.weeks) ? j.weeks : []);
    } catch (e) {
      console.error(e);
      setWeeks([]);
    } finally {
      setLoading(false);
    }
  }



  const openDeleteModal = (week) => {
    setDeleteTarget(week);
    setDeleteError("");
    setConfirmOpen(true);
  };

  const closeDeleteModal = () => {
    if (deleteLoading) return;
    setConfirmOpen(false);
    setDeleteTarget(null);
    setDeleteError("");
  };

  const handleDeleteWeek = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteLoading(true);
      setDeleteError("");
      const identifier = deleteTarget.id ?? deleteTarget.slug ?? deleteTarget.order;
      if (!identifier) {
        throw new Error("Identifier week tidak ditemukan");
      }
      const res = await fetch(`/api/weeks/${encodeURIComponent(String(identifier))}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal menghapus week");
      }
      await loadWeeks();
      closeDeleteModal();
    } catch (error) {
      setDeleteError(error?.message || "Terjadi kesalahan saat menghapus week");
    } finally {
      setDeleteLoading(false);
    }
  };

  useEffect(() => {
    loadWeeks();
  }, []);

  return (
    <Container size="xl" py="lg">
      <Modal opened={confirmOpen} onClose={closeDeleteModal} title={`Hapus Week ${deleteTarget?.title ?? ""}`} centered>
        <Stack gap="sm">
          <Text size="sm">Tindakan ini akan menghapus week beserta seluruh data terkait (materi, quiz, jadwal, dan feedback).</Text>
          {deleteError ? (
            <Alert color="red">{deleteError}</Alert>
          ) : null}
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={closeDeleteModal} disabled={deleteLoading}>
              Batal
            </Button>
            <Button color="red" leftSection={<IconTrash size={16} />} onClick={handleDeleteWeek} loading={deleteLoading}>
              Hapus
            </Button>
          </Group>
        </Stack>
      </Modal>
      <Group justify="space-between" mb="lg" align="flex-end">
        <div>
          <Title order={2} fw={800}>
            Kelola Course
          </Title>
          <Text size="sm" c="dimmed">
            Atur materi dan aktivitas per minggu.
          </Text>
        </div>
        <Button
          component={Link}
          href="/auth/dosen-dashboard/course/input"
          radius="xl"
          leftSection={<IconPlus size={16} />}
        >
          Buat Course Baru
        </Button>
      </Group>

      <Grid gutter="lg">
        <Grid.Col span={{ base: 12 }}>
          <Paper withBorder p="md" radius="lg">
            <Group mb="sm">
              <ThemeIcon variant="light" size="lg">
                <IconCalendar size={18} />
              </ThemeIcon>
              <Title order={4} m={0}>
                Weeks
              </Title>
            </Group>

            {loading ? (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} withBorder radius="lg" p="md">
                    <Skeleton height={6} mb="sm" />
                    <Skeleton height={16} width="60%" mb="xs" />
                    <Skeleton height={12} width="90%" mb="xs" />
                    <Skeleton height={12} width="70%" mb="md" />
                    <Skeleton height={28} width={120} />
                  </Card>
                ))}
              </SimpleGrid>
            ) : weeks.length === 0 ? (
              <Paper withBorder radius="lg" p="xl" style={{ borderStyle: "dashed" }}>
                <Group>
                  <ThemeIcon size="xl" variant="light">
                    <IconCalendarWeek size={22} />
                  </ThemeIcon>
                  <div>
                    <Text fw={600}>Belum ada week</Text>
                    <Text size="sm" c="dimmed">
                      Tambahkan melalui tombol "Buat Course Baru" di kanan atas.
                    </Text>
                  </div>
                </Group>
              </Paper>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                {weeks.map((w) => (
                  <Card
                    key={w.id}
                    withBorder
                    radius="lg"
                    p="md"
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
                    <Box h={6} mb="sm" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
                    <Group justify="space-between" mb={6} align="flex-start">
                      <Group gap="xs">
                        <ThemeIcon variant="light" radius="xl">
                          <IconCalendarWeek size={16} />
                        </ThemeIcon>
                        <Text fw={700}>{w.title}</Text>
                      </Group>
                      <Badge variant="light" color="teal">
                        Week {w.order ?? w.id}
                      </Badge>
                    </Group>

                    <Text size="sm" c="dimmed" lineClamp={3} mb="md">
                      {w.description}
                    </Text>

                    <Group gap="xs">
                      <Button
                        size="xs"
                        variant="light"
                        radius="xl"
                        rightSection={<IconChevronRight size={16} />}
                        component={Link}
                        href={`/auth/dosen-dashboard/course/week/${encodeURIComponent(w.order ?? w.id)}/kelola`}
                        aria-label={`Kelola Week ${w.order ?? w.id}`}
                      >
                        Kelola Week
                      </Button>
                      <Button
                        size="xs"
                        variant="light"
                        color="red"
                        radius="xl"
                        leftSection={<IconTrash size={16} />}
                        onClick={() => openDeleteModal(w)}
                      >
                        Hapus Week
                      </Button>
                    </Group>
                  </Card>
                ))}
              </SimpleGrid>
            )}
          </Paper>
        </Grid.Col>
      </Grid>
    </Container>
  );
}
