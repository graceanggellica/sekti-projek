"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  Badge,
  Box,
  Button,
  Center,
  Divider,
  Group,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { IconAlertCircle, IconPlayerPlay, IconFileCode, IconFolder, IconArrowLeft } from "@tabler/icons-react";
import Link from "next/link";
import { CodeHighlight } from "@mantine/code-highlight";
import { buildCompletionSummary } from "@/components/dosen-dashboard/common/summaryUtils";

const statusLabels = {
  COMPLETED: { label: "Selesai", color: "teal" },
  IN_PROGRESS: { label: "Sedang Dikerjakan", color: "blue" },
  SUBMITTED: { label: "Terkumpul", color: "blue" },
  NOT_SUBMITTED: { label: "Kosong", color: "gray" },
  NOT_STARTED: { label: "Belum Mulai", color: "gray" },
};

const questionStatusLabels = {
  GRADED: { label: "Dinilai", color: "green" },
  SUBMITTED: { label: "Terkumpul", color: "blue" },
  DRAFT: { label: "Draft", color: "yellow" },
  NOT_SUBMITTED: { label: "Kosong", color: "gray" },
};

const extensionToLanguage = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  java: "java",
  c: "c",
  cpp: "cpp",
  rs: "rust",
  go: "go",
  php: "php",
  rb: "ruby",
  swift: "swift",
  kt: "kotlin",
  sql: "sql",
  html: "html",
  css: "css",
  json: "json",
  md: "markdown",
};

function deriveLanguage(filename = "") {
  const parts = String(filename).split(".");
  if (parts.length < 2) return "plaintext";
  const ext = parts.pop()?.toLowerCase();
  return extensionToLanguage[ext] || "plaintext";
}

function parseProjectWorkspaces(project) {
  if (!project?.workspaces) return [];
  const files = [];
  for (const ws of project.workspaces) {
    if (!ws?.codeContent) continue;
    try {
      const parsed = JSON.parse(ws.codeContent);
      const fileEntries = Object.entries(parsed?.files || {});
      for (const [name, content] of fileEntries) {
        files.push({
          id: `${ws.id}-${name}`,
          workspaceId: ws.id,
          workspaceTitle: ws.title || "Workspace",
          name,
          fullPath: `${ws.title || "Workspace"}/${name}`,
          content: content ?? "",
        });
      }
    } catch (err) {
      console.warn("Gagal parse workspace", ws.id, err);
    }
  }
  return files;
}

function SummaryStats({ statistics }) {
  const summary = useMemo(() => buildCompletionSummary(Array(statistics?.completed || 0).fill({ status: "COMPLETED" })), [statistics]);
  return (
    <Group gap="lg" wrap="wrap">
      <Badge color="teal" variant="light">
        Penyelesaian: {statistics?.completed || 0} / {statistics?.total || 0}
      </Badge>
      <Badge color="teal" variant="outline">
        Selesai: {statistics?.completed || 0}
      </Badge>
      <Badge color="blue" variant="outline">
        Proses: {statistics?.inProgress || 0}
      </Badge>
      <Badge color="gray" variant="outline">
        Belum Mulai: {statistics?.notStarted || 0}
      </Badge>
    </Group>
  );
}

export default function CodingTaskProjectReviewPage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const studentId = Array.isArray(params?.studentId) ? params.studentId[0] : params?.studentId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedFileId, setSelectedFileId] = useState(null);
  const [runOutput, setRunOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [modalImage, setModalImage] = useState(null);

  useEffect(() => {
    if (!slug || !studentId) return;
    let active = true;
    async function loadDetail() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`/api/weeks/${encodeURIComponent(slug)}/coding-task/student/${encodeURIComponent(studentId)}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data?.error || "Gagal mengambil detail submission");
        setDetail(data);
        setSelectedIndex(0);
      } catch (err) {
        if (!active) return;
        setError(err.message || "Terjadi kesalahan saat memuat detail");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [slug, studentId]);

  const submissions = detail?.submissions || [];
  const selectedSubmission = submissions[selectedIndex] || null;
  const files = useMemo(() => (selectedSubmission?.project ? parseProjectWorkspaces(selectedSubmission.project) : []), [selectedSubmission]);

  useEffect(() => {
    if (files.length > 0) {
      setSelectedFileId(files[0]?.id);
    } else {
      setSelectedFileId(null);
    }
    setRunOutput("");
  }, [files]);

  const selectedFile = files.find((file) => file.id === selectedFileId) || files[0] || null;

  const handleRun = async () => {
    if (!files.length) {
      setRunOutput("Tidak ada file untuk dijalankan.");
      return;
    }
    setIsRunning(true);
    setRunOutput("Menjalankan kode...");
    try {
      const payloadFiles = files.map((file) => ({
        name: file.name.split("/").pop(),
        content: file.content,
      }));
      const response = await fetch("/api/glot/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: "glot/java:latest",
          payload: { language: "java", files: payloadFiles },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error || "Gagal menjalankan kode");
      let output = result.stdout || "";
      if (result.stderr) {
        output += `${output ? "\n" : ""}Errors:\n${result.stderr}`;
      }
      if (!output) output = "Kode berhasil dijalankan (tanpa output).";
      setRunOutput(output);
    } catch (err) {
      setRunOutput(`Gagal menjalankan kode: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  if (loading) {
    return (
      <Center style={{ minHeight: 320 }}>
        <Loader />
      </Center>
    );
  }

  if (error) {
    return (
      <Alert color="red" icon={<IconAlertCircle size={16} />}>
        {error}
      </Alert>
    );
  }

  if (!detail) {
    return (
      <Alert color="yellow" icon={<IconAlertCircle size={16} />}>
        Data tidak ditemukan.
      </Alert>
    );
  }

  const summary = buildCompletionSummary(submissions, {
    statusAccessor: (submission) => submission.status,
    completedValues: ["COMPLETED"],
    inProgressValues: ["IN_PROGRESS", "SUBMITTED"],
    notStartedValues: ["NOT_SUBMITTED", "NOT_STARTED"],
  });

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap">
        <Stack gap="xs">
          <Group gap="xs">
            <Button component={Link} href={`/auth/dosen-dashboard/report/${encodeURIComponent(slug)}?tab=coding_task`} variant="light" leftSection={<IconArrowLeft size={16} />}>
              Kembali ke laporan
            </Button>
          </Group>
          <Title order={3}>Review Tugas Koding</Title>
          <Text size="sm" c="dimmed">
            Mahasiswa: {detail.student.name} ({detail.student.nim || "N/A"}) �?� {detail.student.className || "-"}
          </Text>
          <Text size="sm" c="dimmed">Email: {detail.student.email || "-"}</Text>
          <Group gap="sm">
            <Badge color="teal" variant="light">
              Total Soal: {summary.total}
            </Badge>
            <Badge color="teal" variant="outline">
              Selesai: {summary.completed}
            </Badge>
            <Badge color="blue" variant="outline">
              Proses: {summary.inProgress}
            </Badge>
            <Badge color="gray" variant="outline">
              Belum Mulai: {summary.notStarted}
            </Badge>
          </Group>
        </Stack>
      </Group>

      <Paper withBorder radius="md" p="md">
        <Title order={5} mb="sm">
          Ringkasan Soal
        </Title>
        <Table highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Soal</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Nilai</Table.Th>
              <Table.Th>Project</Table.Th>
              <Table.Th>Terakhir</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {submissions.map((submission, index) => {
              const statusInfo = statusLabels[submission.status] || statusLabels.NOT_SUBMITTED;
              const isActive = index === selectedIndex;
              return (
                <Table.Tr
                  key={submission.question.id}
                  style={{ cursor: "pointer", backgroundColor: isActive ? "var(--mantine-color-teal-0)" : undefined }}
                  onClick={() => {
                    setSelectedIndex(index);
                    setRunOutput("");
                  }}
                >
                  <Table.Td>
                    <Stack gap={0}>
                      <Text fw={600}>{submission.question.title}</Text>
                      <Text size="xs" c="dimmed">
                        Soal #{submission.question.order} �?� {submission.question.className || "Semua Kelas"}
                      </Text>
                    </Stack>
                  </Table.Td>
                  <Table.Td>
                    <Badge color={statusInfo.color} variant="light">
                      {statusInfo.label}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{submission.grade ?? "-"}</Table.Td>
                  <Table.Td>{submission.project?.title || "-"}</Table.Td>
                  <Table.Td>
                    {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString("id-ID") : "-"}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Paper>

      <Group align="flex-start" grow>
        <Paper withBorder radius="md" p="md" style={{ flex: "0 0 260px" }}>
          <Title order={6} mb="sm">
            Direktori Project
          </Title>
          <ScrollArea h={300}>
            {files.length === 0 ? (
              <Text size="sm" c="dimmed">
                Tidak ada berkas pada project ini.
              </Text>
            ) : (
              <Stack gap="xs">
                {files.map((file) => (
                  <Button
                    key={file.id}
                    variant={file.id === selectedFileId ? "light" : "subtle"}
                    color={file.id === selectedFileId ? "teal" : "gray"}
                    leftSection={<IconFileCode size={16} />}
                    justify="flex-start"
                    onClick={() => setSelectedFileId(file.id)}
                  >
                    <Text size="xs" lineClamp={1}>
                      {file.fullPath}
                    </Text>
                  </Button>
                ))}
              </Stack>
            )}
          </ScrollArea>
        </Paper>

        <Paper withBorder radius="md" p="md" style={{ flex: 1 }}>
          <Group justify="space-between" align="center" mb="sm">
            <Title order={6}>Editor Kode</Title>
            <Group gap="xs">
              {selectedSubmission?.project?.id && (
                <Button component={Link} href={`/auth/dosen-dashboard/workspace/editor?projectId=${encodeURIComponent(selectedSubmission.project.id)}&readOnly=true`} variant="light" size="xs">
                  Buka di Workspace Editor
                </Button>
              )}
              <Button leftSection={<IconPlayerPlay size={16} />} onClick={handleRun} loading={isRunning} disabled={!files.length}>
                Jalankan Kode
              </Button>
            </Group>
          </Group>
          <Divider mb="sm" />
          {selectedFile ? (
            <CodeHighlight code={selectedFile.content ?? ""} language={deriveLanguage(selectedFile.name)} withCopyButton />
          ) : (
            <Text size="sm" c="dimmed">
              Pilih berkas untuk melihat isi kode.
            </Text>
          )}
        </Paper>
      </Group>

      <Paper withBorder radius="md" p="md">
        <Title order={6} mb="sm">
          Hasil Eksekusi
        </Title>
        <ScrollArea h={200}>
          <Text size="sm" style={{ whiteSpace: "pre-wrap", fontFamily: "monospace" }}>
            {runOutput || "Belum ada output."}
          </Text>
        </ScrollArea>
      </Paper>

      {selectedSubmission?.feedback && (
        <Paper withBorder radius="md" p="md">
          <Title order={6}>Catatan Dosen</Title>
          <Text size="sm" c="dimmed" mt="xs">
            {selectedSubmission.feedback}
          </Text>
        </Paper>
      )}

      <Modal opened={!!modalImage} onClose={() => setModalImage(null)} title="Screenshot" size="auto" centered>
        {modalImage && <Image src={modalImage} alt="Screenshot submission" fit="contain" radius="md" />}
      </Modal>
    </Stack>
  );
}
