"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ActionIcon, Alert, Badge, Box, Button, Container, Divider, Group, Loader, Modal, NumberInput, Paper, SimpleGrid, Stack, Text, Textarea, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useDisclosure } from "@mantine/hooks";
import { IconArrowLeft, IconChecklist, IconInfoCircle, IconPlus, IconTrash, IconCheck } from "@tabler/icons-react";

/* ===================== */
/* Utils (TIDAK DIUBAH)  */
/* ===================== */
const normalize = (value) => {
  if (value == null) return null;
  const str = String(value).trim();
  return str.length ? str.toLowerCase() : null;
};

const normalizeBoolean = (value) => {
  if (value === true) return true;
  if (value === false) return false;
  if (typeof value === "string") {
    const lowered = value.toLowerCase();
    if (["true", "1", "yes", "y", "t"].includes(lowered)) return true;
    if (["false", "0", "no", "n", "f"].includes(lowered)) return false;
  }
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
  }
  return Boolean(value);
};

const mapQuestionsFromApi = (questionData = []) =>
  questionData.map((q, index) => ({
    tempId: q.id || `existing-${index}`,
    id: q.id || null,
    type: (q.type || q.answer_type || q.question_type || "MULTIPLE_CHOICE").toUpperCase(),
    text: q.text || q.question_text || "",
    answers: Array.isArray(q.answers || q.options)
      ? (q.answers || q.options).map((answer, idx) => ({
        tempId: answer.id || `ans-${index}-${idx}`,
        id: answer.id || null,
        text: answer.text || answer.answer_text || answer.option_text || "",
        isCorrect: normalizeBoolean(answer.isCorrect ?? answer.correct ?? answer.is_correct ?? answer.iscorrect ?? answer.isCorrectAnswer ?? false),
      }))
      : [],
  }));

/* ===================== */
/* PAGE (FUNGSI TETAP)   */
/* ===================== */
export default function KelolaWeekQuizPage({ params }) {
  const { weekId: rawWeekParam } = use(params);

  const [confirmOpened, { open: openConfirm, close: closeConfirm }] = useDisclosure(false);

  const weekKey = useMemo(() => {
    if (Array.isArray(rawWeekParam)) return decodeURIComponent(rawWeekParam[0] ?? "");
    return decodeURIComponent(rawWeekParam ?? "");
  }, [rawWeekParam]);

  const [weekLoading, setWeekLoading] = useState(true);
  const [weekError, setWeekError] = useState(null);
  const [week, setWeek] = useState(null);

  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState(null);
  const [quizDetails, setQuizDetails] = useState(null);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [timeLimit, setTimeLimit] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [saving, setSaving] = useState(false);

  const resolvedWeekSegment = useMemo(() => {
    if (week?.order != null) return String(week.order);
    if (week?.id != null) return String(week.id);
    return weekKey;
  }, [week?.order, week?.id, weekKey]);

  useEffect(() => {
    let cancelled = false;

    async function fetchWeekDetail() {
      try {
        setWeekLoading(true);
        setWeekError(null);

        const res = await fetch("/api/weeks", { cache: "no-store" });
        if (!res.ok) throw new Error("Gagal memuat data week");

        const payload = await res.json();
        const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];
        const normalizedKey = normalize(weekKey);

        const matchedWeek = weeks.find((item) => {
          const slug = normalize(item?.slug);
          const id = normalize(item?.id);
          const order = normalize(item?.order);
          return [slug, id, order].some((candidate) => candidate && candidate === normalizedKey);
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

    if (weekKey) fetchWeekDetail();
    else {
      setWeek(null);
      setWeekError("Parameter week tidak valid");
      setWeekLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [weekKey]);

  const quizIdentifier = week?.quiz?.id ?? week?.quiz?.slug ?? null;

  useEffect(() => {
    let cancelled = false;

    async function loadQuiz() {
      if (!quizIdentifier) {
        setQuizDetails(null);
        setQuizTitle("");
        setQuizDescription("");
        setTimeLimit(null);
        setQuestions([]);
        setQuizError(null);
        setQuizLoading(false);
        return;
      }

      try {
        setQuizLoading(true);
        setQuizError(null);

        const [metaRes, questionsRes] = await Promise.all([
          fetch(`/api/quizzes/${encodeURIComponent(quizIdentifier)}`, { cache: "no-store" }),
          fetch(`/api/quizzes/${encodeURIComponent(quizIdentifier)}/questions?shuffle=false`, {
            cache: "no-store",
          }),
        ]);

        if (!metaRes.ok) {
          const errorBody = await metaRes.json().catch(() => ({}));
          throw new Error(errorBody?.error || "Gagal memuat quiz");
        }

        if (!questionsRes.ok) {
          const errorBody = await questionsRes.json().catch(() => ({}));
          throw new Error(errorBody?.error || "Gagal memuat pertanyaan quiz");
        }

        const quizData = await metaRes.json();
        const questionData = await questionsRes.json();

        if (!cancelled) {
          setQuizDetails(quizData || null);
          setQuizTitle(quizData?.title || "");
          setQuizDescription(quizData?.description || "");
          setTimeLimit(quizData?.timeLimit ?? quizData?.time_limit ?? null);

          const primaryQuestionsSource = Array.isArray(quizData?.questions) && quizData.questions.length ? quizData.questions : Array.isArray(questionData?.questions) ? questionData.questions : [];

          setQuestions(mapQuestionsFromApi(primaryQuestionsSource));
        }
      } catch (err) {
        if (!cancelled) {
          setQuizDetails(null);
          setQuestions([]);
          setQuizError(err?.message || "Terjadi kesalahan saat memuat quiz");
        }
      } finally {
        if (!cancelled) setQuizLoading(false);
      }
    }

    loadQuiz();

    return () => {
      cancelled = true;
    };
  }, [quizIdentifier]);

  /* ============= */
  /* Handlers (asli) */
  /* ============= */
  const handleAddQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        tempId: `new-${Date.now()}`,
        id: null,
        type: "MULTIPLE_CHOICE",
        text: "",
        answers: [
          { tempId: `ans-${Date.now()}-1`, id: null, text: "", isCorrect: true },
          { tempId: `ans-${Date.now()}-2`, id: null, text: "", isCorrect: false },
        ],
      },
    ]);
  };

  const handleRemoveQuestion = (tempId) => {
    setQuestions((prev) => prev.filter((q) => q.tempId !== tempId));
  };

  const handleQuestionChange = (tempId, field, value) => {
    setQuestions((prev) => prev.map((q) => (q.tempId === tempId ? { ...q, [field]: value } : q)));
  };

  const handleAddAnswer = (questionTempId) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.tempId === questionTempId
          ? {
            ...q,
            answers: [...q.answers, { tempId: `ans-${Date.now()}`, id: null, text: "", isCorrect: false }],
          }
          : q
      )
    );
  };

  const handleRemoveAnswer = (questionTempId, answerTempId) => {
    setQuestions((prev) => prev.map((q) => (q.tempId === questionTempId ? { ...q, answers: q.answers.filter((ans) => ans.tempId !== answerTempId) } : q)));
  };

  const handleAnswerChange = (questionTempId, answerTempId, field, value) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.tempId === questionTempId
          ? {
            ...q,
            answers: q.answers.map((ans) => (ans.tempId === answerTempId ? { ...ans, [field]: value } : ans)),
          }
          : q
      )
    );
  };

  const handleMarkCorrect = (questionTempId, answerTempId) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.tempId === questionTempId
          ? {
            ...q,
            answers: q.answers.map((ans) => ({
              ...ans,
              isCorrect: ans.tempId === answerTempId,
            })),
          }
          : q
      )
    );
  };

  const validateQuiz = () => {
    if (!quizTitle.trim()) {
      notifications.show({
        title: "Validasi Gagal",
        message: "Judul quiz wajib diisi.",
        color: "red"
      });
      return false;
    }

    for (const [index, question] of questions.entries()) {
      if (!question.text.trim()) {
        notifications.show({
          title: "Validasi Gagal",
          message: `Pertanyaan nomor ${index + 1} belum diisi.`,
          color: "red"
        });
        return false;
      }
      if (!Array.isArray(question.answers) || question.answers.length === 0) {
        notifications.show({
          title: "Validasi Gagal",
          message: `Pertanyaan nomor ${index + 1} belum memiliki jawaban.`,
          color: "red"
        });
        return false;
      }
      if (!question.answers.some((ans) => ans.isCorrect)) {
        notifications.show({
          title: "Validasi Gagal",
          message: `Pertanyaan nomor ${index + 1} belum memiliki jawaban benar.`,
          color: "red"
        });
        return false;
      }
      if (question.answers.some((ans) => !ans.text.trim())) {
        notifications.show({
          title: "Validasi Gagal",
          message: `Masih ada jawaban kosong pada pertanyaan nomor ${index + 1}.`,
          color: "red"
        });
        return false;
      }
    }

    return true;
  };

  const handleSaveQuiz = async () => {
    if (!quizIdentifier) return;
    if (!validateQuiz()) return;

    try {
      setSaving(true);

      const payload = {
        title: quizTitle,
        description: quizDescription,
        time_limit: timeLimit != null && timeLimit !== "" ? Number(timeLimit) : null,
        questions: questions.map((question) => ({
          text: question.text,
          type: question.type || "MULTIPLE_CHOICE",
          points: question.points != null ? Number(question.points) : 1,
          options: question.answers.map((answer) => ({
            text: answer.text,
            isCorrect: Boolean(answer.isCorrect),
          })),
        })),
      };

      const res = await fetch(`/api/quizzes/${encodeURIComponent(quizIdentifier)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || body?.message || "Gagal menyimpan perubahan quiz");
      }

      const updatedQuiz = await res.json();
      setQuizDetails(updatedQuiz);
      setQuizTitle(updatedQuiz?.title || "");
      setQuizDescription(updatedQuiz?.description || "");
      setTimeLimit(updatedQuiz?.timeLimit ?? updatedQuiz?.time_limit ?? null);
      if (Array.isArray(updatedQuiz?.questions)) {
        setQuestions(mapQuestionsFromApi(updatedQuiz.questions));
      }

      notifications.show({
        title: "Berhasil",
        message: "Perubahan quiz berhasil disimpan.",
        color: "teal",
        icon: <IconCheck size={16} />
      });
    } catch (err) {
      notifications.show({
        title: "Gagal Menyimpan",
        message: err?.message || "Terjadi kesalahan saat menyimpan quiz.",
        color: "red"
      });
    } finally {
      setSaving(false);
    }
  };

  /* ========================= */
  /* RENDER – Redesain UI saja */
  /* ========================= */
  const renderContent = () => {
    if (weekLoading) {
      return (
        <Group justify="center" py="xl">
          <Loader color="teal" />
        </Group>
      );
    }

    if (weekError) {
      return (
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          {weekError}
        </Alert>
      );
    }

    if (!week) {
      return (
        <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
          Week tidak ditemukan.
        </Alert>
      );
    }

    if (!week.quiz) {
      return (
        <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">
          Week ini belum memiliki quiz yang terhubung.
        </Alert>
      );
    }

    return (
      <Stack gap="lg">
        {/* HEADER CARD – Info Quiz + Save */}
        <Paper
          withBorder
          radius="lg"
          p="lg"
          shadow="sm"
          style={{
            background: "linear-gradient(160deg, rgba(255,255,255,.9), rgba(255,255,255,.7))",
            backdropFilter: "blur(10px)",
          }}
        >
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
              <Group gap="sm" align="center" wrap="wrap">
                <IconChecklist size={18} color="var(--mantine-color-teal-6)" />
                <Title order={4} style={{ lineHeight: 1.2 }}>
                  Kelola Quiz
                </Title>
                <Badge color="teal" variant="light">
                  Week {week.order ?? week.id ?? weekKey}
                </Badge>
              </Group>

              <Button radius="xl" onClick={openConfirm} disabled={quizLoading || weekLoading}>
                Simpan Perubahan
              </Button>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 1, md: 2 }} spacing="md">
              <TextInput label="Judul Quiz" placeholder="Masukkan judul quiz" value={quizTitle} onChange={(e) => setQuizTitle(e.currentTarget.value)} styles={{ label: { fontWeight: 600 }, input: { fontWeight: 600 } }} radius="md" />

              <Group align="flex-end" gap="md" wrap="wrap">
                <NumberInput label="Time Limit (menit)" placeholder="Durasi quiz" value={timeLimit} onChange={(value) => setTimeLimit(value == null ? null : value)} min={0} radius="md" style={{ minWidth: 520 }} />
                <Badge color="gray" variant="light">
                  Jumlah Soal: {questions.length}
                </Badge>
              </Group>
            </SimpleGrid>

            <Textarea label="Deskripsi" placeholder="Deskripsi singkat quiz" value={quizDescription} onChange={(e) => setQuizDescription(e.currentTarget.value)} minRows={2} radius="md" />
          </Stack>
        </Paper>


        {quizLoading ? (
          <Paper withBorder radius="lg" p="lg">
            <Group justify="center" py="md">
              <Loader color="teal" />
            </Group>
          </Paper>
        ) : quizError ? (
          <Alert color="red" icon={<IconInfoCircle size={18} />} variant="light">
            {quizError}
          </Alert>
        ) : questions.length === 0 ? (
          <Alert color="yellow" icon={<IconInfoCircle size={18} />} variant="light">
            Quiz ini belum memiliki pertanyaan.
          </Alert>
        ) : (
          <Stack gap="md">
            {questions.map((question, index) => (
              <Paper
                withBorder
                radius="lg"
                p="lg"
                key={question.tempId}
                shadow="xs"
                style={{
                  background: "linear-gradient(160deg, rgba(255,255,255,.95), rgba(255,255,255,.75))",
                  backdropFilter: "blur(6px)",
                }}
              >
                <Stack gap="sm">
                  {/* Header pertanyaan */}
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Stack gap={4} style={{ flex: 1 }}>
                      <Group justify="space-between" align="center" wrap="wrap">
                        <Text fw={700}>Pertanyaan {index + 1}</Text>
                        <Badge color="gray" variant="light">
                          {question.type === "ESSAY" ? "Essay" : "Pilihan Ganda"}
                        </Badge>
                      </Group>

                      <Textarea placeholder="Tuliskan teks pertanyaan" value={question.text} onChange={(e) => handleQuestionChange(question.tempId, "text", e.currentTarget.value)} minRows={2} radius="md" />
                    </Stack>

                    <ActionIcon color="red" variant="light" onClick={() => handleRemoveQuestion(question.tempId)} radius="md" aria-label="Hapus pertanyaan">
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>

                  <Divider my="xs" />

                  {/* Daftar jawaban */}
                  <Stack gap="xs">
                    {question.answers.map((answer) => (
                      <Group key={answer.tempId} align="flex-start" gap="sm" wrap="nowrap">
                        <ActionIcon
                          color={answer.isCorrect ? "teal" : "gray"}
                          variant={answer.isCorrect ? "filled" : "light"}
                          onClick={() => handleMarkCorrect(question.tempId, answer.tempId)}
                          radius="md"
                          title={answer.isCorrect ? "Jawaban benar" : "Tandai sebagai benar"}
                        >
                          <IconCheck size={16} />
                        </ActionIcon>

                        <Textarea placeholder="Teks jawaban" value={answer.text} onChange={(e) => handleAnswerChange(question.tempId, answer.tempId, "text", e.currentTarget.value)} autosize minRows={1} radius="md" style={{ flex: 1 }} />

                        <ActionIcon color="red" variant="light" onClick={() => handleRemoveAnswer(question.tempId, answer.tempId)} radius="md" aria-label="Hapus jawaban">
                          <IconTrash size={16} />
                        </ActionIcon>
                      </Group>
                    ))}

                    <Button variant="light" size="xs" leftSection={<IconPlus size={14} />} onClick={() => handleAddAnswer(question.tempId)} radius="xl" maw={220}>
                      Tambah Jawaban
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            ))}

            <Button variant="light" leftSection={<IconPlus size={16} />} onClick={handleAddQuestion} radius="xl">
              Tambah Pertanyaan
            </Button>
          </Stack>
        )}
      </Stack>
    );
  };

  return (
    <Container size="xl" py="xl">
      <Button component={Link} href={`/auth/dosen-dashboard/course/week/${encodeURIComponent(resolvedWeekSegment || "")}/kelola`} variant="subtle" size="sm" radius="xl" leftSection={<IconArrowLeft size={16} />} mb="lg">
        Kembali ke kelola week
      </Button>

      {renderContent()}

      <Modal opened={confirmOpened} onClose={closeConfirm} centered radius="lg" title={<Text fw={700}>Konfirmasi Simpan Perubahan</Text>}>
        <Stack gap="sm">
          <Text c="dimmed" size="sm">
            Apakah Anda yakin ingin menyimpan perubahan pada quiz ini? Aksi ini akan memperbarui judul, deskripsi, durasi, dan seluruh pertanyaan/jawaban.
          </Text>

          <Group justify="flex-end" mt="sm">
            <Button variant="light" onClick={closeConfirm} radius="xl">
              Batal
            </Button>
            <Button
              onClick={async () => {
                await handleSaveQuiz(); // jalankan fungsi asli
                closeConfirm(); // tutup modal setelah eksekusi
              }}
              loading={saving}
              radius="xl"
            >
              Ya, Simpan
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}
