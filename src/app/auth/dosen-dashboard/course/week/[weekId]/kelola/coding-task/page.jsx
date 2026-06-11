// src/app/auth/dosen-dashboard/course/week/[weekId]/kelola/coding-task/page.jsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Accordion, Alert, Badge, Box, Button, Container, Group, Loader, Paper, Stack, Text, ThemeIcon, Title, Modal, TextInput, Textarea, ActionIcon, NumberInput, Center } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowLeft, IconCode, IconInfoCircle, IconEdit, IconPlus, IconCheck, IconTrash, IconDeviceFloppy, IconFileCode, IconDatabase } from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";

// Helper untuk mendekode parameter
const decodeParam = (param) => (Array.isArray(param) ? decodeURIComponent(param[0] ?? "") : decodeURIComponent(param ?? ""));

// Komponen Modal Edit Pertanyaan (responsif: fullScreen di mobile)
function QuestionEditModal({ opened, close, question, onSave, onRemove }) {
  const isMobile = useMediaQuery("(max-width: 48em)");
  const [title, setTitle] = useState(question?.title || "");
  const [instructions, setInstructions] = useState(question?.instructions || "");
  const [order, setOrder] = useState(question?.order || 1);
  const [testCases, setTestCases] = useState(question?.test_cases ? JSON.stringify(question.test_cases, null, 2) : "[]");
  const [referenceCode, setReferenceCode] = useState(question?.reference_code || "");
  const [expectedOutput, setExpectedOutput] = useState(question?.expected_output || "");
  const isNew = !question?.id;

  useEffect(() => {
    if (question) {
      setTitle(question.title || "");
      setInstructions(question.instructions || "");
      setOrder(question.order || 1);
      setTestCases(question.test_cases ? JSON.stringify(question.test_cases, null, 2) : "[]");
      setReferenceCode(question.reference_code || "");
      setExpectedOutput(question.expected_output || "");
    }
  }, [question]);

  const handleSave = () => {
    if (!title.trim() || !instructions.trim()) {
      alert("Judul dan instruksi wajib diisi.");
      return;
    }
    
    let parsedTestCases = [];
    try {
      parsedTestCases = JSON.parse(testCases);
    } catch (e) {
      alert("Format Test Cases tidak valid (harus JSON). Contoh: [{\"input\": \"1 2\", \"expected\": \"3\"}]");
      return;
    }

    const safeOrder = Math.max(1, Math.round(order));
    onSave({ 
      ...question, 
      title, 
      instructions, 
      order: safeOrder, 
      test_cases: parsedTestCases,
      reference_code: referenceCode,
      expected_output: expectedOutput,
      className: null 
    });
    close();
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={<Text fw={800} fz="lg" c="teal.8">{isNew ? "✨ Tambah Pertanyaan Baru" : `📝 Edit Pertanyaan ${question?.order}`}</Text>}
      centered
      size={isMobile ? "100%" : "75%"}
      fullScreen={isMobile}
      radius="md"
      overlayProps={{ blur: 3, opacity: 0.5 }}
    >
      <Stack gap="lg" mt="xs">
        {/* Bagian Soal */}
        <Paper withBorder p="md" radius="md" bg="gray.0">
          <Group gap="xs" mb="md">
            <ThemeIcon color="teal" variant="light" size="lg" radius="md">
              <IconCode size={20} />
            </ThemeIcon>
            <Title order={5}>Detail Soal</Title>
          </Group>
          <Group grow align="flex-start" mb="md">
            <TextInput label={<Text fw={600} size="sm">Judul Pertanyaan</Text>} required value={title} onChange={(e) => setTitle(e.currentTarget.value)} placeholder="Contoh: Program Menghitung Luas" />
            <NumberInput label={<Text fw={600} size="sm">Urutan</Text>} required value={order} onChange={(value) => setOrder(value || 1)} min={1} />
          </Group>
          <Textarea label={<Text fw={600} size="sm">Instruksi / Deskripsi Soal</Text>} required value={instructions} onChange={(e) => setInstructions(e.currentTarget.value)} autosize minRows={4} placeholder="Jelaskan detail tugas yang harus diselesaikan mahasiswa..." />
        </Paper>
        
        {/* Bagian Kunci Jawaban & Output */}
        <Paper withBorder p="md" radius="md" shadow="sm" style={{ borderColor: "var(--mantine-color-orange-3)" }}>
          <Group gap="xs" mb="md">
            <ThemeIcon color="orange" variant="light" size="lg" radius="md">
              <IconCheck size={20} />
            </ThemeIcon>
            <Stack gap={2}>
              <Title order={5}>Kunci Jawaban & Output yang Diharapkan</Title>
              <Text size="xs" c="dimmed">Isi bagian ini agar sistem dapat menilai jawaban mahasiswa secara otomatis</Text>
            </Stack>
          </Group>
          
          <Stack gap="md">
            {/* Expected Output - FIELD UTAMA */}
            <Box>
              <Group gap="xs" mb={6}>
                <IconCheck size={18} color="var(--mantine-color-teal-6)" />
                <Text size="sm" fw={700} c="teal.7">Output yang Diharapkan ⭐</Text>
              </Group>
              <Textarea 
                placeholder={"Ketik output yang benar sesuai soal ini...\n(Contoh: jika program mencetak nama, tulis output yang persis sama seperti yang seharusnya muncul di terminal)"}
                value={expectedOutput} 
                onChange={(e) => setExpectedOutput(e.currentTarget.value)} 
                autosize 
                minRows={4}
                maxRows={12}
                styles={{ 
                  input: { 
                    fontFamily: "var(--mantine-font-family-monospace)", 
                    fontSize: "13px", 
                    backgroundColor: "#0d1117", 
                    color: "#58c89b", 
                    padding: "12px", 
                    border: "1px solid #2ea043",
                    borderRadius: "6px"
                  },
                  // Buat placeholder tampak beda (redup & italic) agar tidak mirip isi asli
                  "input::placeholder": {
                    color: "#3d6b4f",
                    fontStyle: "italic",
                  }
                }}
              />
              <Text size="xs" c="teal.6" mt={4} fw={600}>
                ✅ Output ini digunakan sebagai patokan utama penilaian otomatis (auto-scoring). Sesuaikan dengan soal di atas.
              </Text>
            </Box>

            {/* Reference Code */}
            <Box>
              <Group gap="xs" mb={6}>
                <IconFileCode size={18} color="var(--mantine-color-orange-6)" />
                <Text size="sm" fw={600}>Reference Code (Kode Jawaban Benar)</Text>
              </Group>
              <Textarea 
                placeholder="Tulis kode Java yang benar di sini..."
                value={referenceCode} 
                onChange={(e) => setReferenceCode(e.currentTarget.value)} 
                autosize 
                minRows={5}
                styles={{ input: { fontFamily: "var(--mantine-font-family-monospace)", fontSize: "13px", backgroundColor: "var(--mantine-color-dark-8)", color: "var(--mantine-color-gray-3)", padding: "12px", border: "1px solid var(--mantine-color-dark-4)" } }}
              />
            </Box>
          </Stack>
        </Paper>

        <Group justify="flex-end" mt="md" wrap="wrap">
          {!isNew && (
            <Button
              variant="light"
              color="red"
              leftSection={<IconTrash size={16} />}
              onClick={() => {
                onRemove(question.id || question.tempId);
                close();
              }}
              radius="md"
            >
              Hapus Soal
            </Button>
          )}
          <Button variant="default" onClick={close} radius="md">
            Batal
          </Button>
          <Button color="teal" onClick={handleSave} leftSection={<IconDeviceFloppy size={16} />} radius="md">
            Simpan Perubahan
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

export default function KelolaCodingTaskPage() {
  const params = useParams();
  const rawWeekParam = params?.weekId ?? null;
  const weekKey = useMemo(() => decodeParam(rawWeekParam), [rawWeekParam]);

  const [taskDefinition, setTaskDefinition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  const [editModalOpened, editModalHandlers] = useDisclosure(false);
  const [activeQuestion, setActiveQuestion] = useState(null);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftQuestions, setDraftQuestions] = useState([]);
  const taskDefinitionId = taskDefinition?.id;

  const isMobile = useMediaQuery("(max-width: 48em)"); // ~768px

  const loadTaskData = async () => {
    if (!weekKey) {
      setError("Parameter week tidak valid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/codingTasks?week=${encodeURIComponent(weekKey)}`, { cache: "no-store" });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        if (res.status === 404) {
          setTaskDefinition(null);
          return;
        }
        throw new Error(errorData.error || `Gagal memuat task (Status: ${res.status})`);
      }
      const data = await res.json();

      const taskDef = {
        id: data.id,
        title: data.title || `Coding Task Week ${weekKey}`,
        description: data.description || "",
        questions: (data.questions || [])
          .map((q) => ({
            ...q,
            order: Number(q.order) || 1,
            tempId: q.id,
          }))
          .sort((a, b) => a.order - b.order),
      };

      if (!taskDef.id) throw new Error("Task ID tidak ditemukan, tidak bisa di-edit. Pastikan definisi tugas sudah ada di database.");

      setTaskDefinition(taskDef);
      setDraftTitle(taskDef.title);
      setDraftDescription(taskDef.description);
      setDraftQuestions(taskDef.questions);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat memuat data tugas.");
      setTaskDefinition(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTaskData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey]);

  const handleStartEdit = () => {
    if (!taskDefinitionId) return;
    setIsEditing(true);
    setDraftTitle(taskDefinition.title);
    setDraftDescription(taskDefinition.description);
    setDraftQuestions(taskDefinition.questions);
    setSaveMessage(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setDraftTitle(taskDefinition.title);
    setDraftDescription(taskDefinition.description);
    setDraftQuestions(taskDefinition.questions);
  };

  const handleOpenQuestionModal = (question) => {
    setActiveQuestion(question);
    editModalHandlers.open();
  };

  const handleAddQuestion = () => {
    setActiveQuestion({
      tempId: `new-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      id: null,
      title: "Pertanyaan Baru",
      instructions: "Tulis instruksi soal di sini.",
      order: (draftQuestions.length > 0 ? Math.max(...draftQuestions.map((q) => q.order)) : 0) + 1,
      className: null,
    });
    editModalHandlers.open();
  };

  const handleSaveQuestion = (updatedQuestion) => {
    setDraftQuestions((prev) => {
      const index = prev.findIndex((q) => q.id === updatedQuestion.id || q.tempId === updatedQuestion.tempId);
      if (index > -1) {
        const newQuestions = [...prev];
        newQuestions[index] = updatedQuestion;
        return newQuestions.sort((a, b) => a.order - b.order);
      }
      return [...prev, updatedQuestion].sort((a, b) => a.order - b.order);
    });
    notifications.show({
      title: "Soal Disimpan",
      message: "Perubahan pada butir soal berhasil disimpan ke draf.",
      color: "teal",
    });
    editModalHandlers.close();
  };

  const handleRemoveQuestion = (idOrTempId) => {
    setDraftQuestions((prev) => prev.filter((q) => q.id !== idOrTempId && q.tempId !== idOrTempId));
    notifications.show({
      title: "Soal Dihapus",
      message: "Butir soal telah dihapus dari draf.",
      color: "red",
    });
    editModalHandlers.close();
  };

  const handleSaveTask = async () => {
    if (!taskDefinitionId) {
      setSaveMessage({ type: "error", text: "ID Tugas tidak ditemukan." });
      return;
    }
    if (!draftTitle.trim()) {
      setSaveMessage({ type: "error", text: "Judul Tugas wajib diisi." });
      return;
    }
    if (draftQuestions.length === 0) {
      setSaveMessage({ type: "error", text: "Minimal harus ada satu pertanyaan." });
      return;
    }

    setSaving(true);
    setSaveMessage(null);

    const questionsPayload = draftQuestions.map((q, index) => ({
      ...(q.id && { id: q.id }),
      title: q.title.trim(),
      instructions: q.instructions.trim(),
      order: index + 1,
      test_cases: q.test_cases,
      reference_code: q.reference_code,
      expected_output: q.expected_output || "",
      className: null,
    }));

    try {
      const res = await fetch(`/api/codingTasks/${taskDefinitionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draftTitle.trim(),
          description: draftDescription.trim(),
          questions: questionsPayload,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal menyimpan perubahan task.");
      }

      await loadTaskData();
      setIsEditing(false);
      notifications.show({
        title: "Berhasil!",
        message: "Seluruh perubahan tugas koding telah berhasil disimpan ke database.",
        color: "teal",
      });
      setSaveMessage({ type: "success", text: "Perubahan tugas koding berhasil disimpan." });
    } catch (err) {
      notifications.show({
        title: "Gagal Menyimpan",
        message: err.message || "Terjadi kesalahan saat menyimpan ke database.",
        color: "red",
      });
      setSaveMessage({ type: "error", text: err.message || "Terjadi kesalahan saat menyimpan." });
    } finally {
      setSaving(false);
    }
  };

  // --- Render Logic ---
  const backHref = useMemo(() => `/auth/dosen-dashboard/course/week/${encodeURIComponent(weekKey)}/kelola`, [weekKey]);
  const questionCount = isEditing ? draftQuestions.length : taskDefinition?.questions?.length || 0;
  const currentTitle = isEditing ? draftTitle : taskDefinition?.title || `Coding Task Week ${weekKey}`;

  // Loader
  if (loading) {
    return (
      <Container fluid px="md" py="xl">
        <Center style={{ height: 240 }}>
          <Loader />
        </Center>
      </Container>
    );
  }

  // Error
  if (error) {
    return (
      <Container fluid px="md" py="xl">
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          {error}
        </Alert>
      </Container>
    );
  }

  // Not found
  if (!taskDefinition) {
    return (
      <Container fluid px="md" py="xl">
        <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />} mb="lg">
          Kembali ke kelola week {weekKey}
        </Button>
        <Alert color="gray" icon={<IconInfoCircle size={18} />} variant="light">
          Definisi tugas koding <b>tidak ditemukan</b> untuk minggu ini. Silakan buat satu melalui halaman input mata kuliah.
        </Alert>
      </Container>
    );
  }

  // ====== EDIT MODE (full-width + sticky action bar) ======
  if (isEditing) {
    return (
      <Box w="100%" mih="100vh">
        <Container fluid px={{ base: "md", md: "xl" }} py="xl">
          {/* Back */}
          <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />} mb="lg">
            Kembali ke kelola week {weekKey}
          </Button>

          {/* Sticky Action Bar */}
          <Paper withBorder radius="lg" p="md" mb="lg" style={{ position: "sticky", top: 0, zIndex: 5, backdropFilter: "blur(6px)" }}>
            <Group justify="space-between" align="center" wrap="wrap">
              <Title order={3} maw="100%">
                Edit Task: {taskDefinition.title}
              </Title>
              <Group wrap="wrap">
                <Button variant="default" onClick={handleCancelEdit} radius="md">
                  Batal Edit
                </Button>
                <Button onClick={handleSaveTask} loading={saving} color="teal" leftSection={<IconCheck size={16} />} radius="md">
                  Simpan Perubahan
                </Button>
              </Group>
            </Group>
          </Paper>

          {saveMessage && (
            <Alert color={saveMessage.type === "success" ? "teal" : "red"} mb="md">
              {saveMessage.text}
            </Alert>
          )}

          {/* Form utama */}
          <Stack gap="xl">
            <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }} shadow="sm">
              <Group gap="xs" mb="md">
                <ThemeIcon variant="light" color="teal" size="lg" radius="md">
                  <IconEdit size={20} />
                </ThemeIcon>
                <Title order={4}>Informasi Utama Tugas</Title>
              </Group>
              <Stack gap="md">
                <TextInput label={<Text fw={600} size="sm">Judul Tugas</Text>} required value={draftTitle} onChange={(e) => setDraftTitle(e.currentTarget.value)} placeholder="Masukkan judul..." size="md" />
                <Textarea label={<Text fw={600} size="sm">Deskripsi Tugas</Text>} value={draftDescription} onChange={(e) => setDraftDescription(e.currentTarget.value)} autosize minRows={4} placeholder="Tambahkan deskripsi..." size="md" />
              </Stack>
            </Paper>

            <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }} shadow="sm">
              <Group justify="space-between" mb="lg" wrap="wrap" align="center">
                <Group gap="xs">
                  <ThemeIcon variant="light" color="blue" size="lg" radius="md">
                    <IconCode size={20} />
                  </ThemeIcon>
                  <Title order={4}>Daftar Soal Praktik</Title>
                  <Badge color="teal" variant="light" size="lg" ml="sm">{draftQuestions.length} Soal</Badge>
                </Group>
                <Button onClick={handleAddQuestion} color="teal" variant="light" radius="md" leftSection={<IconPlus size={16} />}>
                  Tambah Soal Baru
                </Button>
              </Group>

              <Stack gap="sm">
                {draftQuestions.map((q) => (
                  <Paper key={q.id || q.tempId} withBorder p="md" radius="md" style={{ transition: "all 0.2s", "&:hover": { borderColor: "var(--mantine-color-teal-5)" } }}>
                    <Group justify="space-between" align="center" wrap="nowrap">
                      <Group gap="md" style={{ overflow: "hidden" }}>
                        <ThemeIcon variant="filled" color="teal" radius="xl" size="md">
                          {q.order}
                        </ThemeIcon>
                        <Text size="md" fw={600} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {q.title}
                        </Text>
                      </Group>
                      <Button onClick={() => handleOpenQuestionModal(q)} variant="light" color="blue" size="xs" radius="md" leftSection={<IconEdit size={14} />}>
                        Edit Soal
                      </Button>
                    </Group>
                  </Paper>
                ))}
                {draftQuestions.length === 0 && (
                  <Paper withBorder p="xl" radius="md" bg="gray.0" ta="center">
                    <Text c="dimmed">Belum ada soal. Klik tombol "Tambah Soal Baru" untuk mulai membuat soal praktik.</Text>
                  </Paper>
                )}
              </Stack>
            </Paper>
          </Stack>

          {activeQuestion && <QuestionEditModal opened={editModalOpened} close={editModalHandlers.close} question={activeQuestion} onSave={handleSaveQuestion} onRemove={handleRemoveQuestion} />}
        </Container>
      </Box>
    );
  }

  // ====== VIEW MODE (full-width) ======
  return (
    <Box w="100%" mih="100vh">
      <Container fluid px={{ base: "md", md: "xl" }} py="xl">
        <Group justify="space-between" mb="lg" align="center" wrap="wrap">
          <Button component={Link} href={backHref} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />}>
            Kembali ke kelola week {weekKey}
          </Button>

          <Button onClick={handleStartEdit} leftSection={<IconEdit size={16} />} size="md" variant="light">
            Edit Task
          </Button>
        </Group>

        {saveMessage && (
          <Alert color={saveMessage.type === "success" ? "teal" : "red"} mb="md">
            {saveMessage.text}
          </Alert>
        )}

        {/* Header Card */}
        <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }} mb="lg">
          <Box h={6} mb="md" style={{ background: "linear-gradient(90deg, var(--mantine-color-teal-5), var(--mantine-color-blue-5))" }} />
          <Group align="flex-start" gap="sm" wrap="nowrap">
            <ThemeIcon variant="light" radius="xl" size="lg">
              <IconCode size={18} />
            </ThemeIcon>
            <Stack gap={6} style={{ minWidth: 0 }}>
              <Title order={3} fw={800} lh={1.2} style={{ wordBreak: "break-word" }}>
                {currentTitle}
              </Title>
              {taskDefinition.description && (
                <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-wrap" }}>
                  {taskDefinition.description}
                </Text>
              )}
              <Badge color="teal" variant="light" w="fit-content">
                {questionCount} Pertanyaan
              </Badge>
            </Stack>
          </Group>
        </Paper>

        {/* Daftar Pertanyaan */}
        {questionCount === 0 ? (
          <Alert color="gray" icon={<IconInfoCircle size={18} />} variant="light">
            Tugas koding ditemukan, namun belum memiliki butir soal yang terkait. Silakan klik Edit Task untuk menambahkan soal.
          </Alert>
        ) : (
          <Paper withBorder radius="lg" p={{ base: "md", md: "xl" }}>
            <Title order={4} mb="md">
              Daftar Pertanyaan
            </Title>
            <Accordion variant="separated" chevronPosition="right">
              {taskDefinition.questions.map((q) => (
                <Accordion.Item key={q.id} value={String(q.id)}>
                  <Accordion.Control>
                    <Group gap="sm">
                      <ThemeIcon variant="filled" color="teal" radius="xl" size="md">{q.order}</ThemeIcon>
                      <Box style={{ flex: 1, overflow: "hidden" }}>
                        <Text fw={600} style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{q.title}</Text>
                        <Group gap="xs" mt={2}>
                          {q.expected_output && <Badge color="teal" size="xs" variant="dot">Ada Expected Output</Badge>}
                          {q.reference_code && <Badge color="orange" size="xs" variant="dot">Ada Reference Code</Badge>}
                          {Array.isArray(q.test_cases) && q.test_cases.length > 0 && <Badge color="blue" size="xs" variant="dot">{q.test_cases.length} Test Case</Badge>}
                        </Group>
                      </Box>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
                      <Box>
                        <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={4}>Instruksi</Text>
                        <Text size="sm" style={{ whiteSpace: "pre-line" }}>{q.instructions}</Text>
                      </Box>

                      {q.expected_output && (
                        <Box>
                          <Text size="xs" fw={700} c="teal.6" tt="uppercase" mb={4}>⭐ Output yang Diharapkan</Text>
                          <Paper withBorder p="sm" radius="md" style={{ background: "#0d1117", border: "1px solid #2ea043" }}>
                            <Text size="sm" style={{ fontFamily: "var(--mantine-font-family-monospace)", color: "#58c89b", whiteSpace: "pre-wrap" }}>
                              {q.expected_output}
                            </Text>
                          </Paper>
                        </Box>
                      )}

                      {q.reference_code && (
                        <Box>
                          <Text size="xs" fw={700} c="orange.6" tt="uppercase" mb={4}>Reference Code</Text>
                          <Paper withBorder p="sm" radius="md" style={{ background: "var(--mantine-color-dark-8)" }}>
                            <Text size="sm" style={{ fontFamily: "var(--mantine-font-family-monospace)", color: "var(--mantine-color-gray-3)", whiteSpace: "pre-wrap" }}>
                              {q.reference_code}
                            </Text>
                          </Paper>
                        </Box>
                      )}

                      {Array.isArray(q.test_cases) && q.test_cases.length > 0 && (
                        <Box>
                          <Text size="xs" fw={700} c="blue.6" tt="uppercase" mb={4}>Test Cases ({q.test_cases.length})</Text>
                          <Paper withBorder p="sm" radius="md" style={{ background: "var(--mantine-color-dark-8)" }}>
                            <Text size="sm" style={{ fontFamily: "var(--mantine-font-family-monospace)", color: "var(--mantine-color-green-4)", whiteSpace: "pre-wrap" }}>
                              {JSON.stringify(q.test_cases, null, 2)}
                            </Text>
                          </Paper>
                        </Box>
                      )}
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </Paper>
        )}
      </Container>
    </Box>
  );
}
