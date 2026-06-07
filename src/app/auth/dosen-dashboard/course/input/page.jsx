"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ActionIcon, Alert, Badge, Button, Card, Container, Divider, FileInput, Grid, Group, NumberInput, Paper, Stack, Stepper, Switch, Text, TextInput, Textarea, Title } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconArrowLeft, IconArrowRight, IconCheck, IconFileUpload, IconPlus, IconTrash, IconInfoCircle } from "@tabler/icons-react";

import { supabase } from "@/lib/supabase";
import SimpleDateTimePicker from "@/components/SimpleDateTimePicker";

// =====================================
// Helpers & constants (unchanged logic)
// =====================================
const MAX_STEP_INDEX = 7;

const slugify = (input) =>
  input
    .toString()
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();

const createEmptyQuizQuestion = () => ({
  text: "",
  points: 1,
  options: [
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
  ],
});

const createEmptyCodingTask = () => ({ title: "", instructions: "" });

const FEEDBACK_CLASSES = ["IT", "DS"];

const createEmptyFeedbackLink = (className) => ({ className, title: "", url: "", description: "" });

// Small presentational components
function StatTile({ label, value, badge }) {
  return (
    <Card withBorder radius="md" p="md" shadow="sm">
      <Stack gap={4}>
        <Text size="sm" c="dimmed">
          {label}
        </Text>
        {badge ? (
          <Badge color="teal" size="lg" radius="sm">
            {value}
          </Badge>
        ) : (
          <Title order={3}>{value}</Title>
        )}
      </Stack>
    </Card>
  );
}

function Section({ title, description, children }) {
  return (
    <Card withBorder radius="xl" p="lg" shadow="sm">
      <Stack gap="md">
        {(title || description) && (
          <Stack gap={4}>
            {title && <Title order={4}>{title}</Title>}
            {description && (
              <Text size="sm" c="dimmed">
                {description}
              </Text>
            )}
          </Stack>
        )}
        {children}
      </Stack>
    </Card>
  );
}

export default function CourseSetupPage() {
  const isLgUp = useMediaQuery("(min-width: 62em)"); // Mantine lg breakpoint

  // =====================
  // Local state (original)
  // =====================
  const [activeStep, setActiveStep] = useState(0);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [nextOrder, setNextOrder] = useState(1);
  const [orderError, setOrderError] = useState("");

  const [weekInfo, setWeekInfo] = useState({ title: "", description: "" });
  const [materialState, setMaterialState] = useState({
    pdfPath: "",
    pdfUrl: "",
    uploadedFileName: "",
    uploadError: "",
    isUploading: false,
  });
  const [videoState, setVideoState] = useState({ description: "", url: "" });
  const [quizState, setQuizState] = useState({
    description: "",
    timeLimit: 30,
    questions: [createEmptyQuizQuestion()],
  });
  const [codingTaskState, setCodingTaskState] = useState({ description: "", tasks: [createEmptyCodingTask()] });
  const [feedbackLinks, setFeedbackLinks] = useState(() => FEEDBACK_CLASSES.map((cls) => createEmptyFeedbackLink(cls)));
  const [quizScheduleState, setQuizScheduleState] = useState({
    IT: { start: null, deadline: null },
    DS: { start: null, deadline: null },
  });

  const scheduleErrors = useMemo(() => {
    const compute = (entry = {}) => {
      const start = entry.start instanceof Date && !Number.isNaN(entry.start?.getTime?.()) ? entry.start : null;
      const deadline = entry.deadline instanceof Date && !Number.isNaN(entry.deadline?.getTime?.()) ? entry.deadline : null;
      return {
        start: start ? "" : "Waktu mulai wajib dipilih",
        deadline: !deadline ? "Deadline wajib dipilih" : start && deadline && start >= deadline ? "Deadline harus setelah waktu mulai" : "",
      };
    };
    return {
      IT: compute(quizScheduleState.IT),
      DS: compute(quizScheduleState.DS),
    };
  }, [quizScheduleState.IT, quizScheduleState.DS]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveResult, setSaveResult] = useState(null);

  // =====================
  // Utils (original)
  // =====================
  const formatDateTime = (value) => {
    if (!value) return "-";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const trimString = (value) => (typeof value === "string" ? value.trim() : "");
  const nullableString = (value) => {
    const trimmed = trimString(value);
    return trimmed.length ? trimmed : null;
  };

  // =====================
  // Effects
  // =====================
  useEffect(() => {
    let cancelled = false;
    const fetchOrder = async () => {
      try {
        setLoadingOrder(true);
        const res = await fetch("/api/weeks", { cache: "no-store" });
        const payload = await res.json().catch(() => ({}));
        if (cancelled) return;
        const count = Array.isArray(payload?.weeks) ? payload.weeks.length : 0;
        setNextOrder(Math.max(count + 1, 1));
      } catch (error) {
        console.error("Failed to fetch weeks", error);
        if (!cancelled) setOrderError(error?.message || "Gagal memuat week");
      } finally {
        if (!cancelled) setLoadingOrder(false);
      }
    };
    fetchOrder();
    return () => {
      cancelled = true;
    };
  }, []);

  // =====================
  // Derived values
  // =====================
  const computedWeekSlug = useMemo(() => `week-${nextOrder}`, [nextOrder]);
  const computedMaterialSlug = useMemo(() => {
    if (!weekInfo.title.trim()) return `${computedWeekSlug}-material`;
    return slugify(weekInfo.title.trim());
  }, [weekInfo.title, computedWeekSlug]);

  const computedQuizTitle = useMemo(() => (weekInfo.title.trim() ? weekInfo.title.trim() : `Quiz ${computedWeekSlug}`), [weekInfo.title, computedWeekSlug]);
  const computedVideoTitle = computedQuizTitle;

  const savedWeekIdentifier = useMemo(() => {
    if (!saveResult?.week) return null;
    if (saveResult.week.slug) return saveResult.week.slug;
    if (saveResult.week.id != null) return String(saveResult.week.id);
    if (saveResult.week.order != null) return String(saveResult.week.order);
    return null;
  }, [saveResult]);

  const savedWeekHref = useMemo(() => {
    if (!savedWeekIdentifier) return null;
    return `/auth/dosen-dashboard/course/week/${encodeURIComponent(savedWeekIdentifier)}/kelola`;
  }, [savedWeekIdentifier]);

  const savedSchedules = useMemo(() => {
    let list = Array.isArray(saveResult?.quizSchedules) ? saveResult.quizSchedules : Array.isArray(saveResult?.quiz?.schedules) ? saveResult.quiz.schedules : [];
    if ((!list || list.length === 0) && saveResult?.quizSchedule) {
      list = [saveResult.quizSchedule];
    }
    return (list || []).reduce((acc, item) => {
      if (item?.className) {
        acc[String(item.className).toUpperCase()] = item;
      }
      return acc;
    }, {});
  }, [saveResult]);

  // =====================
  // Handlers (original)
  // =====================
  const handlePdfUpload = async (file) => {
    if (!file) {
      setMaterialState({ pdfPath: "", pdfUrl: "", uploadedFileName: "", uploadError: "", isUploading: false });
      return;
    }
    setMaterialState((prev) => ({ ...prev, isUploading: true, uploadError: "", pdfUrl: "" }));
    try {
      const extension = file.name.split(".").pop() || "pdf";
      const safeName = slugify(file.name.replace(`.${extension}`, "")) || "materi";
      const path = `${computedMaterialSlug}/${Date.now()}-${safeName}.${extension}`;
      const { data: uploadData, error: uploadError } = await supabase.storage.from("materials").upload(path, file, { cacheControl: "3600", upsert: true });
      if (uploadError) throw uploadError;
      const { data: publicData, error: publicError } = supabase.storage.from("materials").getPublicUrl(path);
      const publicUrl = publicData?.publicUrl || "";
      setMaterialState((prev) => ({
        ...prev,
        pdfPath: uploadData?.path || path,
        pdfUrl: publicUrl,
        uploadedFileName: file.name,
        isUploading: false,
        uploadError: publicUrl ? "" : publicError?.message || "Tidak dapat membuat URL publik",
      }));
    } catch (error) {
      console.error("Upload PDF gagal", error);
      setMaterialState((prev) => ({ ...prev, uploadError: error?.message || "Upload gagal", isUploading: false, pdfUrl: "" }));
    }
  };

  const updateQuizQuestion = (index, payload) => {
    setQuizState((prev) => ({ ...prev, questions: prev.questions.map((q, i) => (i === index ? { ...q, ...payload } : q)) }));
  };

  const updateQuizOption = (qIndex, oIndex, payload) => {
    setQuizState((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => {
        if (i !== qIndex) return question;
        return { ...question, options: question.options.map((option, j) => (j === oIndex ? { ...option, ...payload } : option)) };
      }),
    }));
  };

  const addQuizOption = (qIndex) => {
    setQuizState((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => (i === qIndex ? { ...question, options: [...question.options, { text: "", isCorrect: false }] } : question)),
    }));
  };

  const removeQuizOption = (qIndex, oIndex) => {
    setQuizState((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => {
        if (i !== qIndex) return question;
        const filtered = question.options.filter((_, idx) => idx !== oIndex);
        return { ...question, options: filtered.length ? filtered : [{ text: "", isCorrect: true }] };
      }),
    }));
  };

  const toggleQuizCorrect = (qIndex, oIndex) => {
    setQuizState((prev) => ({
      ...prev,
      questions: prev.questions.map((question, i) => {
        if (i !== qIndex) return question;
        return { ...question, options: question.options.map((option, idx) => ({ ...option, isCorrect: idx === oIndex })) };
      }),
    }));
  };

  const addCodingTask = () => {
    setCodingTaskState((prev) => ({ ...prev, tasks: [...prev.tasks, createEmptyCodingTask()] }));
  };

  const updateCodingTask = (index, payload) => {
    setCodingTaskState((prev) => ({ ...prev, tasks: prev.tasks.map((task, i) => (i === index ? { ...task, ...payload } : task)) }));
  };

  const removeCodingTask = (index) => {
    setCodingTaskState((prev) => ({ ...prev, tasks: prev.tasks.filter((_, i) => i !== index) }));
  };

  const updateFeedbackLink = (index, payload) => {
    setFeedbackLinks((prev) => prev.map((item, i) => (i === index ? { ...item, ...payload } : item)));
  };

  const isStepValid = useMemo(() => {
    if (loadingOrder) return false;
    switch (activeStep) {
      case 0:
        return weekInfo.title.trim().length > 0;
      case 1:
        return Boolean(materialState.pdfPath);
      case 2:
        return Boolean(videoState.url.trim());
      case 3:
        return quizState.timeLimit > 0 && quizState.questions.every((q) => q.text.trim() && q.options.some((opt) => opt.text.trim()));
      case 4:
        return codingTaskState.tasks.every((task) => task.title.trim() && task.instructions?.trim());
      case 5:
        return feedbackLinks.every((link) => link.title.trim() && link.url.trim());
      case 6:
        return !scheduleErrors.IT.start && !scheduleErrors.IT.deadline && !scheduleErrors.DS.start && !scheduleErrors.DS.deadline;
      default:
        return true;
    }
  }, [activeStep, loadingOrder, weekInfo.title, materialState.pdfPath, videoState, quizState, codingTaskState, feedbackLinks, scheduleErrors.IT, scheduleErrors.DS]);

  const goNext = () => setActiveStep((prev) => Math.min(prev + 1, MAX_STEP_INDEX));
  const goBack = () => setActiveStep((prev) => Math.max(prev - 1, 0));

  const resetWizard = () => {
    setWeekInfo({ title: "", description: "" });
    setMaterialState({ pdfPath: "", pdfUrl: "", uploadedFileName: "", uploadError: "", isUploading: false });
    setVideoState({ description: "", url: "" });
    setQuizState({ description: "", timeLimit: 30, questions: [createEmptyQuizQuestion()] });
    setCodingTaskState({ description: "", tasks: [createEmptyCodingTask()] });
    setFeedbackLinks(FEEDBACK_CLASSES.map((cls) => createEmptyFeedbackLink(cls)));
    setQuizScheduleState({ IT: { start: null, deadline: null }, DS: { start: null, deadline: null } });
    setSaveError("");
    setSaveResult(null);
    setSaving(false);
    setActiveStep(0);
  };

  const handleSave = async () => {
    if (saving) return;
    if (materialState.isUploading) {
      setSaveError("Tunggu hingga proses upload selesai");
      setSaveResult(null);
      return;
    }
    if (!materialState.pdfPath) {
      setSaveError("File PDF materi belum diunggah");
      setSaveResult(null);
      return;
    }
    if (!materialState.pdfUrl) {
      setSaveError("File PDF materi belum memiliki URL publik");
      setSaveResult(null);
      return;
    }
    if (scheduleErrors.IT.start || scheduleErrors.IT.deadline || scheduleErrors.DS.start || scheduleErrors.DS.deadline) {
      const firstErrorEntry = [
        { label: "IT", data: scheduleErrors.IT },
        { label: "DS", data: scheduleErrors.DS },
      ].find((entry) => entry.data.start || entry.data.deadline);
      const message = firstErrorEntry ? `${firstErrorEntry.label}: ${firstErrorEntry.data.start || firstErrorEntry.data.deadline}` : "Jadwal quiz belum lengkap";
      setSaveError(message);
      setSaveResult(null);
      return;
    }

    setSaving(true);
    setSaveError("");

    try {
      const payload = {
        week: {
          order: nextOrder,
          title: trimString(weekInfo.title) || computedWeekSlug,
          description: nullableString(weekInfo.description),
          slug: computedWeekSlug,
        },
        material: {
          slug: computedMaterialSlug,
          title: trimString(weekInfo.title) || computedWeekSlug,
          description: nullableString(weekInfo.description),
          pdfUrl: materialState.pdfUrl,
          storagePath: materialState.pdfPath,
        },
        video: {
          title: computedVideoTitle,
          description: nullableString(videoState.description),
          url: trimString(videoState.url),
        },
        quiz: {
          title: computedQuizTitle,
          description: nullableString(quizState.description),
          timeLimitMinutes: quizState.timeLimit,
          questions: quizState.questions.map((question) => ({
            text: trimString(question.text),
            type: "MULTIPLE_CHOICE",
            points: question.points,
            options: question.options.map((option) => ({
              text: trimString(option.text),
              isCorrect: Boolean(option.isCorrect),
            })),
          })),
        },
        codingTask: {
          title: `Coding Task ${computedWeekSlug}`,
          description: nullableString(codingTaskState.description),
          tasks: codingTaskState.tasks.map((task) => ({
            title: trimString(task.title),
            instructions: trimString(task.instructions),
          })),
        },
        feedbackLinks: feedbackLinks
          .map((link) => ({
            className: (link.className || "").toUpperCase() || null,
            title: trimString(link.title),
            url: trimString(link.url),
            description: nullableString(link.description),
          }))
          .filter((link) => link.className && link.title && link.url),
        quizSchedules: ["IT", "DS"].map((className) => ({
          className,
          startTime: quizScheduleState[className]?.start instanceof Date ? quizScheduleState[className].start.toISOString() : null,
          deadline: quizScheduleState[className]?.deadline instanceof Date ? quizScheduleState[className].deadline.toISOString() : null,
        })),
      };

      const res = await fetch("/api/course-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Gagal menyimpan setup course");
      }

      const result = await res.json();
      setSaveResult(result);
      const nextOrderValue = Number(result?.week?.order);
      if (Number.isFinite(nextOrderValue)) {
        setNextOrder(nextOrderValue + 1);
      }
    } catch (error) {
      setSaveError(error?.message || "Terjadi kesalahan saat menyimpan data");
      setSaveResult(null);
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // UI
  // =====================================
  return (
    <Container size="xl" py="xl">
      {/* Header */}
      <Group justify="space-between" mb="lg" align="flex-end">
        <Button component={Link} href="/auth/dosen-dashboard/course" variant="subtle" leftSection={<IconArrowLeft size={18} />}>
          Kembali ke daftar course
        </Button>
      </Group>

      {/* Error for order */}
      {orderError && (
        <Alert color="red" mb="lg">
          {orderError}
        </Alert>
      )}

      {/* Content wrapper */}
      <Paper withBorder radius="xl" p="lg" shadow="md">
        {/* On small screen we keep horizontal stepper; on lg make it horizontal too (content is long).*/}
        <Stepper active={activeStep} onStepClick={setActiveStep} allowNextStepsSelect={false} size="sm" color="teal" orientation={isLgUp ? "horizontal" : "horizontal"}>
          {/* STEP 0: WEEK */}
          <Stepper.Step label="Week" description="Judul & deskripsi">
            <Stack gap="lg" mt="md">
              <Grid gutter="md">
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <StatTile label="Week berikutnya" value={loadingOrder ? "Memuat..." : nextOrder} />
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <StatTile label="Slug otomatis" value={computedWeekSlug} badge />
                </Grid.Col>
              </Grid>

              <Section title="Informasi week" description="Judul digunakan untuk seluruh bagian (materi, video, dan quiz).">
                <TextInput label="Judul Week" withAsterisk placeholder="Mis. Pengenalan OOP" value={weekInfo.title} onChange={(e) => setWeekInfo((prev) => ({ ...prev, title: e?.currentTarget?.value || e?.target?.value || "" }))} />
                <Textarea
                  label="Deskripsi Week"
                  placeholder="Tuliskan ringkasan topik yang akan dibahas"
                  autosize
                  minRows={3}
                  value={weekInfo.description}
                  onChange={(e) => setWeekInfo((prev) => ({ ...prev, description: e?.currentTarget?.value || e?.target?.value || "" }))}
                />
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 1: MATERI */}
          <Stepper.Step label="Materi" description="Upload PDF">
            <Stack gap="lg" mt="md">
              <Section
                title="File materi (PDF)"
                description={
                  <>
                    Judul & deskripsi mengikuti <strong>Week</strong>. Slug materi:
                  </>
                }
              >
                <Group gap={8} mt="xs">
                  <Badge color="teal">
                    {computedMaterialSlug}
                  </Badge>
                </Group>

                <FileInput
                  label="Upload PDF Materi"
                  placeholder="Pilih file PDF"
                  leftSection={<IconFileUpload size={18} />}
                  accept="application/pdf"
                  withAsterisk
                  onChange={handlePdfUpload}
                  disabled={materialState.isUploading}
                />

                {materialState.isUploading && (
                  <Alert color="blue">
                    Mengunggah file, mohon tunggu...
                  </Alert>
                )}

                {materialState.uploadedFileName && !materialState.isUploading && (
                  <Alert color="teal" icon={<IconCheck size={18} />}>
                    File <strong>{materialState.uploadedFileName}</strong> tersimpan sebagai{" "}
                    <code>{materialState.pdfPath}</code>
                  </Alert>
                )}

                {materialState.uploadError && (
                  <Alert color="red">
                    {materialState.uploadError}
                  </Alert>
                )}
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 2: VIDEO */}
          <Stepper.Step label="Video" description="Konten pendukung">
            <Stack gap="lg" mt="md">
              <Section
                title="Informasi video"
                description={
                  <>
                    Judul video mengikuti judul week: <strong>{computedVideoTitle}</strong>
                  </>
                }
              >
                <Textarea
                  label="Deskripsi Video"
                  placeholder="Opsional: rangkuman video atau catatan instruktur"
                  autosize
                  minRows={2}
                  value={videoState.description}
                  onChange={(e) => setVideoState((prev) => ({ ...prev, description: e?.currentTarget?.value || e?.target?.value || "" }))}
                />
                <TextInput label="URL Video" placeholder="https://..." withAsterisk value={videoState.url} onChange={(e) => setVideoState((prev) => ({ ...prev, url: e?.currentTarget?.value || e?.target?.value || "" }))} />
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 3: QUIZ */}
          <Stepper.Step label="Quiz" description="Soal & waktu">
            <Stack gap="lg" mt="md">
              <Section title={`Judul quiz: ${computedQuizTitle}`}>
                <Textarea
                  label="Deskripsi Quiz"
                  placeholder="Instruksi atau catatan"
                  autosize
                  minRows={2}
                  value={quizState.description}
                  onChange={(e) => setQuizState((prev) => ({ ...prev, description: e?.currentTarget?.value || e?.target?.value || "" }))}
                />
                <NumberInput label="Durasi Quiz (menit)" min={5} value={quizState.timeLimit} onChange={(value) => setQuizState((prev) => ({ ...prev, timeLimit: typeof value === "number" ? value : 0 }))} withAsterisk />

                <Divider label="Pertanyaan" labelPosition="left" my="md" />

                <Stack gap="md">
                  {quizState.questions.map((question, qIndex) => (
                    <Card key={qIndex} withBorder radius="lg" p="md" shadow="xs">
                      <Stack gap="sm">
                        <Group justify="space-between" align="flex-start">
                          <Text fw={600}>Pertanyaan {qIndex + 1}</Text>
                          {quizState.questions.length > 1 && (
                            <ActionIcon
                              color="red"
                              variant="light"
                              onClick={() =>
                                setQuizState((prev) => ({
                                  ...prev,
                                  questions: prev.questions.filter((_, idx) => idx !== qIndex),
                                }))
                              }
                            >
                              <IconTrash size={16} />
                            </ActionIcon>
                          )}
                        </Group>
                        <Textarea label="Teks Pertanyaan" autosize minRows={2} value={question.text} onChange={(e) => updateQuizQuestion(qIndex, { text: e?.currentTarget?.value || e?.target?.value || "" })} />
                        <NumberInput label="Bobot Poin" min={1} value={question.points} onChange={(value) => updateQuizQuestion(qIndex, { points: typeof value === "number" ? value : 1 })} />
                        <Stack gap="xs">
                          {question.options.map((option, oIndex) => (
                            <Paper
                              key={oIndex}
                              withBorder
                              radius="md"
                              p="sm"
                              style={{
                                background: option.isCorrect ? "var(--mantine-color-teal-0)" : undefined,
                              }}
                            >
                              <Group align="flex-start" gap="md" wrap="nowrap">
                                <Switch checked={option.isCorrect} onChange={() => toggleQuizCorrect(qIndex, oIndex)} label="Jawaban benar" />
                                <TextInput placeholder={`Pilihan ${oIndex + 1}`} value={option.text} onChange={(e) => updateQuizOption(qIndex, oIndex, { text: e?.currentTarget?.value || e?.target?.value || "" })} style={{ flex: 1 }} />
                                {question.options.length > 2 && (
                                  <ActionIcon color="red" variant="subtle" onClick={() => removeQuizOption(qIndex, oIndex)}>
                                    <IconTrash size={16} />
                                  </ActionIcon>
                                )}
                              </Group>
                            </Paper>
                          ))}
                          <Button variant="light" leftSection={<IconPlus size={16} />} onClick={() => addQuizOption(qIndex)}>
                            Tambah opsi
                          </Button>
                        </Stack>
                      </Stack>
                    </Card>
                  ))}
                  <Button variant="default" leftSection={<IconPlus size={16} />} onClick={() => setQuizState((prev) => ({ ...prev, questions: [...prev.questions, createEmptyQuizQuestion()] }))}>
                    Tambah pertanyaan
                  </Button>
                </Stack>
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 4: CODING TASK */}
          <Stepper.Step label="Coding Task" description="Instruksi praktikum">
            <Stack gap="lg" mt="md">
              <Section title="Instruksi umum" description="Gambaran umum tugas coding untuk mahasiswa.">
                <Textarea
                  placeholder="Gambaran umum tugas coding"
                  autosize
                  minRows={3}
                  value={codingTaskState.description}
                  onChange={(e) => setCodingTaskState((prev) => ({ ...prev, description: e?.currentTarget?.value || e?.target?.value || "" }))}
                />

                <Divider label="Butir tugas" labelPosition="left" my="md" />

                <Stack gap="md">
                  {codingTaskState.tasks.map((task, index) => (
                    <Card key={index} withBorder radius="lg" p="md" shadow="xs">
                      <Stack gap="sm">
                        <Group justify="space-between" align="flex-start">
                          <Text fw={600}>Task {index + 1}</Text>
                          {codingTaskState.tasks.length > 1 && (
                            <ActionIcon color="red" variant="light" onClick={() => removeCodingTask(index)}>
                              <IconTrash size={16} />
                            </ActionIcon>
                          )}
                        </Group>
                        <TextInput label="Judul" withAsterisk placeholder="Soal 1 : Class & Method dasar" value={task.title} onChange={(e) => updateCodingTask(index, { title: e?.currentTarget?.value || e?.target?.value || "" })} />
                        <Textarea
                          label="Instruksi"
                          withAsterisk
                          placeholder="Jelaskan langkah yang harus dilakukan mahasiswa"
                          autosize
                          minRows={3}
                          value={task.instructions}
                          onChange={(e) => updateCodingTask(index, { instructions: e?.currentTarget?.value || e?.target?.value || "" })}
                        />
                      </Stack>
                    </Card>
                  ))}
                  <Button variant="light" leftSection={<IconPlus size={16} />} onClick={addCodingTask}>
                    Tambah task
                  </Button>
                </Stack>
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 5: FEEDBACK */}
          <Stepper.Step label="Feedback" description="Link umpan balik">
            <Stack gap="lg" mt="md">
              <Section title="Form umpan balik per kelas" description="Tambahkan tautan form untuk setiap kelas.">
                <Stack gap="md">
                  {FEEDBACK_CLASSES.map((className, index) => {
                    const link = feedbackLinks.find((item) => (item.className || className).toUpperCase() === className) || createEmptyFeedbackLink(className);
                    return (
                      <Card key={`${className}-${index}`} withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="sm">
                          <Text fw={600}>Kelas {className}</Text>
                          <TextInput label="Judul" placeholder={`Feedback ${className}`} value={link.title} onChange={(e) => updateFeedbackLink(index, { ...link, className, title: e?.currentTarget?.value || e?.target?.value || "" })} />
                          <TextInput label="URL form" placeholder="https://..." value={link.url} onChange={(e) => updateFeedbackLink(index, { ...link, className, url: e?.currentTarget?.value || e?.target?.value || "" })} />
                          <Textarea
                            label="Deskripsi (opsional)"
                            autosize
                            minRows={2}
                            value={link.description}
                            onChange={(e) => updateFeedbackLink(index, { ...link, className, description: e?.currentTarget?.value || e?.target?.value || "" })}
                          />
                        </Stack>
                      </Card>
                    );
                  })}
                </Stack>
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 6: JADWAL */}
          <Stepper.Step label="Jadwal Quiz" description="Waktu pelaksanaan">
            <Stack gap="lg" mt="md">
              <Section title="Atur jadwal per kelas" description="Tentukan jadwal mulai dan batas waktu pengerjaan quiz untuk masing-masing kelas.">
                {["IT", "DS"].map((className) => (
                  <Card key={className} withBorder radius="lg" p="md" shadow="xs">
                    <Stack gap="sm">
                      <Group justify="space-between" align="center">
                        <Text fw={600}>Kelas {className}</Text>
                      </Group>
                      <Group gap="md" grow align="flex-start">
                        <SimpleDateTimePicker
                          label="Waktu mulai"
                          value={quizScheduleState[className]?.start || null}
                          onChange={(value) =>
                            setQuizScheduleState((prev) => ({
                              ...prev,
                              [className]: { ...(prev[className] || {}), start: value },
                            }))
                          }
                          withAsterisk
                          error={scheduleErrors?.[className]?.start}
                        />
                        <SimpleDateTimePicker
                          label="Deadline"
                          value={quizScheduleState[className]?.deadline || null}
                          onChange={(value) =>
                            setQuizScheduleState((prev) => ({
                              ...prev,
                              [className]: { ...(prev[className] || {}), deadline: value },
                            }))
                          }
                          withAsterisk
                          error={scheduleErrors?.[className]?.deadline}
                          minDate={quizScheduleState[className]?.start || undefined}
                        />
                      </Group>
                    </Stack>
                  </Card>
                ))}
              </Section>
            </Stack>
          </Stepper.Step>

          {/* STEP 7: REVIEW */}
          <Stepper.Completed>
            <Stack gap="lg" mt="md">
              {saveResult ? (
                <Alert color="teal" icon={<IconCheck size={18} />}>
                  Week <strong>{saveResult.week?.title || weekInfo.title || computedWeekSlug}</strong> berhasil disimpan.
                </Alert>
              ) : (
                <Alert color="blue" icon={<IconInfoCircle size={18} />}>
                  Review informasi sebelum disimpan, kemudian klik Simpan untuk membuat week baru.
                </Alert>
              )}
              {saveError && (
                <Alert color="red" icon={<IconInfoCircle size={18} />}>
                  {" "}
                  {saveError}{" "}
                </Alert>
              )}

              <Section title="Ringkasan">
                <Stack gap="lg">
                  <Grid gutter="lg">
                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Card withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="xs">
                          <Title order={4}>Week</Title>
                          <Text fw={600}>{weekInfo.title || "(Belum diisi)"}</Text>
                          <Text c="dimmed">{weekInfo.description || "Belum ada deskripsi"}</Text>
                          <Divider my="sm" />
                          <Title order={4}>Materi</Title>

                          <Group gap={8}>
                            <Text>Slug:</Text>
                            <Badge color="teal">
                              {saveResult?.material?.slug || computedMaterialSlug}
                            </Badge>
                          </Group>

                          <Text>File PDF: {materialState.pdfPath || "Belum diupload"}</Text>
                          {saveResult?.material?.pdfUrl && (
                            <Text size="sm" c="dimmed">
                              URL Publik: {saveResult.material.pdfUrl}
                            </Text>
                          )}
                          <Divider my="sm" />
                          <Title order={4}>Video</Title>
                          <Text>{computedVideoTitle}</Text>
                          <Text c="dimmed">{videoState.description || "(tidak ada deskripsi)"}</Text>
                          <Text c="dimmed">URL: {videoState.url || "-"}</Text>
                        </Stack>
                      </Card>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Card withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="xs">
                          <Title order={4}>Quiz</Title>
                          <Text>{computedQuizTitle}</Text>
                          <Text c="dimmed">Durasi: {quizState.timeLimit || 0} menit</Text>
                          <Stack gap={8} mt={8}>
                            {quizState.questions.map((question, index) => (
                              <Paper key={index} withBorder radius="sm" p="sm">
                                <Text fw={500}>
                                  {index + 1}. {question.text || "(Belum diisi)"}
                                </Text>
                                <Text size="sm" c="dimmed">
                                  Poin: {question.points}
                                </Text>
                                <Stack gap={4} mt={4}>
                                  {question.options.map((option, idx) => (
                                    <Group gap="xs" key={idx}>
                                      <Badge color={option.isCorrect ? "teal" : "gray"}>{option.isCorrect ? "Benar" : "Pilihan"}</Badge>
                                      <Text size="sm">{option.text || "(kosong)"}</Text>
                                    </Group>
                                  ))}
                                </Stack>
                              </Paper>
                            ))}
                          </Stack>
                        </Stack>
                      </Card>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Card withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="xs">
                          <Title order={4}>Jadwal Quiz</Title>
                          <Stack gap="xs">
                            {["IT", "DS"].map((className) => {
                              const serverSchedule = savedSchedules[className];
                              const local = quizScheduleState[className] || {};
                              return (
                                <Paper key={className} withBorder radius="sm" p="sm">
                                  <Text fw={600}>Kelas {className}</Text>
                                  <Text size="sm">Mulai: {formatDateTime(serverSchedule?.start_time || local.start)}</Text>
                                  <Text size="sm">Deadline: {formatDateTime(serverSchedule?.deadline || local.deadline)}</Text>
                                </Paper>
                              );
                            })}
                          </Stack>
                        </Stack>
                      </Card>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12, md: 6 }}>
                      <Card withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="xs">
                          <Title order={4}>Coding Task</Title>
                          <Text c="dimmed">{codingTaskState.description || "Tidak ada deskripsi"}</Text>
                          <Stack gap={8}>
                            {codingTaskState.tasks.map((task, index) => (
                              <Paper key={index} withBorder radius="sm" p="sm">
                                <Text fw={600}>{task.title || "(Belum diisi)"}</Text>
                                <Text size="sm" c="dimmed">
                                  {task.instructions || "-"}
                                </Text>
                              </Paper>
                            ))}
                          </Stack>
                        </Stack>
                      </Card>
                    </Grid.Col>

                    <Grid.Col span={{ base: 12 }}>
                      <Card withBorder radius="lg" p="md" shadow="xs">
                        <Stack gap="xs">
                          <Title order={4}>Feedback</Title>
                          <Stack gap={8}>
                            {FEEDBACK_CLASSES.map((className, index) => {
                              const link = feedbackLinks.find((item) => (item.className || className).toUpperCase() === className) || createEmptyFeedbackLink(className);
                              return (
                                <Paper key={`${className}-${index}`} withBorder radius="sm" p="sm">
                                  <Text fw={600}>
                                    Kelas {className} - {link.title || "(Belum diisi)"}
                                  </Text>
                                  <Text size="sm">{link.url || "-"}</Text>
                                  <Text size="sm" c="dimmed">
                                    {link.description || ""}
                                  </Text>
                                </Paper>
                              );
                            })}
                          </Stack>
                        </Stack>
                      </Card>
                    </Grid.Col>
                  </Grid>
                </Stack>
              </Section>

              <Group justify="space-between">
                <Button variant="default" leftSection={<IconArrowLeft size={16} />} onClick={goBack}>
                  Kembali
                </Button>
                <Group>
                  {savedWeekHref && (
                    <Button component={Link} href={savedWeekHref} variant="light">
                      Buka halaman kelola week
                    </Button>
                  )}
                  <Button variant="subtle" onClick={resetWizard} disabled={saving}>
                    Reset
                  </Button>
                  <Button color="teal" leftSection={<IconCheck size={16} />} onClick={handleSave} loading={saving} disabled={saving || materialState.isUploading}>
                    Simpan
                  </Button>
                </Group>
              </Group>
            </Stack>
          </Stepper.Completed>
        </Stepper>

        {/* NAV CONTROLS (for steps 0..6) */}
        {activeStep <= MAX_STEP_INDEX - 1 && (
          <Group justify="space-between" mt="xl">
            <Button variant="default" leftSection={<IconArrowLeft size={16} />} onClick={goBack} disabled={activeStep === 0}>
              Kembali
            </Button>
            <Button rightSection={<IconArrowRight size={16} />} onClick={goNext} disabled={!isStepValid}>
              {activeStep === MAX_STEP_INDEX - 1 ? "Review" : "Lanjut"}
            </Button>
          </Group>
        )}
      </Paper>
    </Container>
  );
}
