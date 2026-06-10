"use client";

import { useEffect, useMemo, useState } from "react";
import { Accordion, Button, Box, Text, Modal, Loader, Alert, Card, ScrollArea, Group, Paper, Title, TextInput, SegmentedControl, Stack, Badge, LoadingOverlay, Code, Tabs, ActionIcon, Grid } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconFolder, IconCircleCheck, IconAlertCircle, IconPlus, IconSearch, IconAlertTriangle, IconEye, IconCode, IconTerminal, IconCalendar, IconCheck, IconX, IconPlayerPlay, IconArrowLeft, IconLock } from "@tabler/icons-react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useXapiTracking } from "@/hooks/useXapiTracking";

// ─── FEATURE FLAGS ───────────────────────────────────────────────────────────
// Set ke `true` untuk menampilkan kembali kartu skor & breakdown nilai
const ENABLE_AUTOSCORING = false;
// ─────────────────────────────────────────────────────────────────────────────

const ProjectItem = ({ project, isSelected, onSelect, disabled }) => (
  <Card
    withBorder
    shadow="sm"
    p="md"
    mb="sm"
    onClick={!disabled ? onSelect : undefined}
    style={{
      cursor: disabled ? "not-allowed" : "pointer",
      borderColor: isSelected ? "#20c997" : disabled ? "#ced4da" : "#e9ecef",
      borderWidth: "2px",
      opacity: disabled ? 0.5 : 1,
    }}
  >
    <Group justify="space-between">
      <Group>
        <IconFolder size={24} />
        <Box>
          <Text fw={500}>{project.title}</Text>
          <Text size="xs" c="dimmed">
            Updated: {new Date(project.updatedAt || project.updated_at).toLocaleString()}
          </Text>
        </Box>
      </Group>
      {isSelected && <IconCircleCheck size={24} color="teal" />}
      {disabled && <IconAlertTriangle size={18} color="gray" />}
    </Group>
  </Card>
);

export default function CodingTaskSubmissionPage() {
  const { week } = useParams();
  const router = useRouter();
  const weekKey = Array.isArray(week) ? week[0] : week;

  // --- PELACAKAN xAPI: Impor semua fungsi yang dibutuhkan ---
  const { isReady, trackPageView, trackInteraction, trackInputChange, trackTaskSubmissionInitiated, trackTaskSubmitted, trackTaskSubmissionFailed } = useXapiTracking();

  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [qState, setQState] = useState({});
  const [className, setClassName] = useState(null);
  const [modalOpened, modalHandlers] = useDisclosure(false);
  const [modalQuestionId, setModalQuestionId] = useState(null);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittedProjectIds, setSubmittedProjectIds] = useState([]); // Track submitted project IDs
  
  // Preview State
  const [previewModalOpened, setPreviewModalOpened] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewProject, setPreviewProject] = useState(null);
  const [previewExecutionResult, setPreviewExecutionResult] = useState({});
  const [isPreviewExecuting, setIsPreviewExecuting] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const handleRunPreviewCode = async (workspace) => {
    setIsPreviewExecuting(true);
    setPreviewExecutionResult((prev) => ({ ...prev, [workspace.id]: null }));

    let content = { files: {} };
    try {
      content = typeof workspace.code_content === 'string' 
        ? JSON.parse(workspace.code_content) 
        : (workspace.code_content || { files: {} });
    } catch (e) {}

    const fileNames = Object.keys(content.files || {});
    const filesForGlot = fileNames.map((name) => ({
      name: name,
      content: content.files[name] || ""
    }));

    try {
      const res = await fetch("/api/glot/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: "glot/java:latest",
          payload: {
            language: "java",
            files: filesForGlot,
          }
        })
      });

      const data = await res.json();
      setPreviewExecutionResult((prev) => ({
        ...prev,
        [workspace.id]: data
      }));
    } catch (err) {
      setPreviewExecutionResult((prev) => ({
        ...prev,
        [workspace.id]: { error: err.message || "Gagal menjalankan kode." }
      }));
    } finally {
      setIsPreviewExecuting(false);
    }
  };

  const handlePreviewProject = async (projectId) => {
    if (!projectId) return;
    setPreviewLoading(true);
    setPreviewModalOpened(true);
    setPreviewError("");
    setPreviewProject(null);
    try {
      const res = await fetch(`/api/workspaceProjects/${projectId}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal mengambil detail project");
      }
      const data = await res.json();
      setPreviewProject(data.project);
    } catch (err) {
      console.error(err);
      setPreviewError(err.message || "Terjadi kesalahan saat mengambil detail project.");
    } finally {
      setPreviewLoading(false);
    }
  };

  // --- PELACAKAN xAPI: Siapkan konteks halaman ---
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  // --- PELACAKAN xAPI: Lacak saat halaman ini dilihat ---
  useEffect(() => {
    if (isReady && title) {
      trackPageView(`Halaman Tugas: ${title}`, currentPageUrl);
    }
  }, [isReady, title]);

  // --- PELACAKAN xAPI: Lacak input pencarian project di modal dengan debounce ---
  useEffect(() => {
    if (!searchQuery) return;
    const handler = setTimeout(() => {
      if (isReady) {
        trackInputChange(`task-page#project-search-input`, `Input Pencarian Project`, searchQuery, currentPageUrl);
      }
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery, isReady]);

  // Logika fetch data (diperbarui untuk cek status submission project)
  useEffect(() => {
    async function fetchData() {
      if (!weekKey) return;
      setLoading(true);
      setError("");
      try {
        const [taskRes, projectsRes] = await Promise.all([
          fetch(`/api/codingTasks?week=${encodeURIComponent(weekKey)}`, { cache: "no-store" }),
          fetch("/api/workspaceProjects?scope=own", { cache: "no-store" }),
        ]);
        if (!taskRes.ok) {
          const errorData = await taskRes.json().catch(() => ({}));
          throw new Error(errorData.error || "Gagal mengambil informasi tugas dari API.");
        }
        const taskData = await taskRes.json();
        setTitle(taskData.title || `Tugas Minggu ${weekKey}`);
        setQuestions(taskData.questions || []);

        const meRes = await fetch("/api/me", { cache: "no-store" });
        if (meRes.ok) {
          const me = await meRes.json();
          const cls = me?.user?.profile?.className || me?.user?.className || me?.className || null;
          setClassName(cls);
        }

        // Inisialisasi state per soal
        setQState(() => {
          const init = {};
          for (const q of taskData.questions || []) {
            init[q.id] = {
              finalProjectId: q.submission?.project_id || null,
              submissionUrl: q.submission?.submission_url || "",
              submittingType: null, // null, 'submit', or 'finalize'
              status: { error: "", success: "" },
              submission: q.submission,
            };
          }
          return init;
        });

        if (!projectsRes.ok) throw new Error("Gagal memuat daftar project.");
        const projectsData = await projectsRes.json();
        const fetchedProjects = projectsData?.projects || [];

        // Cek status submission untuk setiap project
        const submissionChecks = await Promise.all(
          fetchedProjects.map(async (project) => {
            const submissionRes = await fetch(`/api/workspaceProjects/${project.id}/submissions`, { cache: "no-store" });
            if (submissionRes.ok) {
              const submissionData = await submissionRes.json();
              return submissionData.hasSubmissions ? project.id : null;
            }
            return null;
          })
        );
        const submittedIds = submissionChecks.filter((id) => id !== null);
        setSubmittedProjectIds(submittedIds);

        // Update projects dengan status submission
        setProjects(
          fetchedProjects.map((project) => ({
            ...project,
            hasSubmissions: submittedIds.includes(project.id),
          }))
        );
      } catch (err) {
        setError(err.message || "Terjadi kesalahan.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [weekKey]);

  // Logika filter dan sort (diperbarui untuk mempertimbangkan status submission)
  const filteredAndSortedProjects = useMemo(() => {
    return projects
      .filter((project) => !project.hasSubmissions && project.title.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.updated_at);
        const dateB = new Date(b.updatedAt || b.updated_at);
        return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
      });
  }, [projects, searchQuery, sortOrder]);

  // --- PELACAKAN xAPI: Helper yang diperbarui dengan konteks ---
  const handleTrackInteraction = (id, name) => {
    if (isReady) trackInteraction(id, name, currentPageUrl);
  };

  // Handlers lainnya diperbarui untuk menggunakan helper
  const isQuestionLocked = (questionId) => {
    const sub = qState[questionId]?.submission;
    return !!sub?.submitted_at || !!sub?.submittedAt || sub?.is_final === true || sub?.attempts >= 3;
  };
  const getProjectById = (id) => (id ? projects.find((p) => p.id === id) : undefined);
  const openSelectProjectModal = (questionId) => {
    const current = qState[questionId]?.finalProjectId || null;
    setModalQuestionId(questionId);
    setSelectedProjectId(current);
    handleTrackInteraction(`task-page#open-modal-${questionId}`, `Buka Modal Pilih Project - Soal ${questionId}`);
    modalHandlers.open();
  };
  const handleProjectSelect = (project) => {
    if (!project.hasSubmissions) {
      setSelectedProjectId(project.id);
      handleTrackInteraction(`task-page#select-project-${project.id}`, `Pilih Project di Modal: ${project.title}`);
    }
  };
  const handleConfirmSelection = () => {
    if (!modalQuestionId || !selectedProjectId) return;
    setQState((prev) => ({
      ...prev,
      [modalQuestionId]: { ...prev[modalQuestionId], finalProjectId: selectedProjectId, status: { error: "", success: "" } },
    }));
    handleTrackInteraction(`task-page#confirm-selection-${modalQuestionId}`, `Konfirmasi Pilih Project - Soal ${modalQuestionId}`);
    modalHandlers.close();
  };
  const handleSubmitQuestion = async (question) => {
    const { id: questionId } = question;
    const state = qState[questionId] || {};
    const taskId = `task-${weekKey}#question-${questionId}`;
    handleTrackInteraction(`task-page#submit-question-${questionId}`, `Tombol Kirim Jawaban - Soal: ${question.title}`);
    if (!state.finalProjectId) {
      setQState((prev) => ({
        ...prev,
        [questionId]: { ...prev[questionId], status: { error: "Silakan pilih project terlebih dahulu.", success: "" } },
      }));
      return;
    }
    setQState((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], submittingType: 'submit', status: { error: "", success: "" } },
    }));
    if (isReady) trackTaskSubmissionInitiated(taskId, `${title} - ${question.title}`, state.finalProjectId, state.submissionUrl?.trim() || null, currentPageUrl);
    try {
      const res = await fetch("/api/codingTasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          week_key: weekKey,
          question_id: questionId,
          project_id: state.finalProjectId,
          submission_url: state.submissionUrl?.trim() || null,
          class_name: className || undefined,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Gagal mengirim jawaban.");
      }
      const payload = await res.json();
      const newSubmission = payload?.submission || null;
      setQState((prev) => ({
        ...prev,
        [questionId]: { ...prev[questionId], submission: newSubmission, submittingType: null, status: { error: "", success: "Jawaban berhasil dikirim!" } },
      }));
      if (isReady) trackTaskSubmitted(taskId, `${title} - ${question.title}`, newSubmission, currentPageUrl);
      // Update submitted project IDs after successful submission
      setSubmittedProjectIds((prev) => [...new Set([...prev, state.finalProjectId])]);
      setProjects((prev) =>
        prev.map((project) =>
          project.id === state.finalProjectId ? { ...project, hasSubmissions: true } : project
        )
      );
    } catch (err) {
      setQState((prev) => ({
        ...prev,
        [questionId]: { ...prev[questionId], submittingType: null, status: { error: err.message, success: "" } },
      }));
      if (isReady) trackTaskSubmissionFailed(taskId, `${title} - ${question.title}`, err.message, currentPageUrl);
    }
  };

  const handleFinalizeQuestion = async (question) => {
    const { id: questionId } = question;
    const state = qState[questionId] || {};
    
    setQState((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], submittingType: 'finalize', status: { error: "", success: "" } },
    }));

    try {
      const res = await fetch("/api/codingTasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          week_key: weekKey,
          question_id: questionId,
          project_id: state.finalProjectId,
          action: "finalize",
        }),
      });

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Gagal memfinalisasi jawaban.");
      }

      const payload = await res.json();
      const newSubmission = payload?.submission || null;
      
      setQState((prev) => ({
        ...prev,
        [questionId]: { 
          ...prev[questionId], 
          submission: newSubmission, 
          submittingType: null, 
          status: { error: "", success: "Jawaban telah difinalisasi dan skor telah dimasukkan ke total." } 
        },
      }));
    } catch (err) {
      setQState((prev) => ({
        ...prev,
        [questionId]: { ...prev[questionId], submittingType: null, status: { error: err.message, success: "" } },
      }));
    }
  };



  // NEW: Handler for creating new workspace in new tab
  const handleCreateWorkspace = () => {
    const newTitle = `${title}`;
    const newDesc = `Tugas untuk modul: ${title}`;
    window.open(`/auth/dashboard/workspace?newTitle=${encodeURIComponent(newTitle)}&newDesc=${encodeURIComponent(newDesc)}`, '_blank', 'noopener,noreferrer');
    handleTrackInteraction("task-page#create-workspace-button", "Tombol: Buat Workspace");
  };

  const scoreSummary = useMemo(() => {
    if (!questions.length) return { total: 0, max: 0, count: 0 };
    
    let total = 0;
    let submittedCount = 0;
    
    questions.forEach(q => {
      const state = qState[q.id];
      
      if (state?.submission && (state.submission.is_final || state.submission.attempts >= 3)) {
        // Ambil nilai dari state terbaru (bukan dari data fetch awal)
        const grade = state?.submission?.grade || 0;
        total += (grade > 10 ? grade / 10 : grade);
        submittedCount++;
      }
    });
    
    return { total, max: questions.length * 10, count: submittedCount };
  }, [questions, qState]);

  if (loading)
    return (
      <Box maw={800} mx="auto" mt="xl">
        <Loader />
      </Box>
    );
  if (error)
    return (
      <Box maw={800} mx="auto" mt="xl">
        <Alert color="red" title="Error" icon={<IconAlertCircle />}>
          {error}
        </Alert>
      </Box>
    );

  return (
    <Box maw={900} mx="auto" mt="xl">
      <Title order={2}>
        {title || `Coding Task ${weekKey}`}{" "}
        {className ? (
          <Text span c="dimmed" fw={400}>
            (Kelas {className})
          </Text>
        ) : null}
      </Title>

      {/* ENABLE_AUTOSCORING = false → kartu Total Skor & Progress disembunyikan */}
      {ENABLE_AUTOSCORING && (
      <Grid mt="md">
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Card withBorder radius="md" p="md" style={{ background: "linear-gradient(135deg, #e6fcf5 0%, #ffffff 100%)", borderLeft: "5px solid #20c997" }}>
            <Group justify="space-between">
              <Stack gap={0}>
                <Text size="xs" style={{ color: "#000000" }} tt="uppercase" fw={900}>Total Skor Diperoleh</Text>
                <Title order={3} c="teal">{Number(scoreSummary.total.toFixed(1))} / {scoreSummary.max}</Title>
              </Stack>
              <IconCircleCheck size={32} color="#20c997" />
            </Group>
          </Card>
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Card withBorder radius="md" p="md" style={{ background: "linear-gradient(135deg, #e7f5ff 0%, #ffffff 100%)", borderLeft: "5px solid #228be6" }}>
            <Group justify="space-between">
              <Stack gap={0}>
                <Text size="xs" style={{ color: "#000000" }} tt="uppercase" fw={900}>Progress Pengerjaan</Text>
                <Title order={3} c="blue">{scoreSummary.count} / {questions.length} Soal</Title>
              </Stack>
              <IconCode size={32} color="#228be6" />
            </Group>
          </Card>
        </Grid.Col>
      </Grid>
      )}{/* end ENABLE_AUTOSCORING */}
      <Paper withBorder p="lg" mt="md">
        <Box mb="md">
          <Text fw={500}>Instruksi & Pengumpulan Per Soal</Text>
        </Box>
        <Accordion variant="separated">
          {questions.length > 0 ? (
            questions.map((q) => {
              const state = qState[q.id] || {};
              const isLocked = isQuestionLocked(q.id);
              const chosenProject = getProjectById(state.finalProjectId);
              return (
                <Accordion.Item key={q.id} value={q.id}>
                  <Accordion.Control onClick={() => handleTrackInteraction(`task-page#open-question-${q.id}`, `Buka Accordion Soal: ${q.title}`)}>
                    <Group gap="xs">
                      <Text fw={500}>
                        {q.order ? `${q.order}. ` : ""} {q.title}
                      </Text>
                      {isLocked && (
                        <Badge variant="light" color="teal" leftSection={<IconLock size={12} />}>
                          Terkunci
                        </Badge>
                      )}
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    {isLocked && (
                      <Alert icon={<IconLock size={16} />} title="Tugas Terkunci" color="teal" variant="light" mb="md">
                        Jawaban Anda telah dikumpulkan. Tugas ini tidak dapat diubah lagi.
                      </Alert>
                    )}
                    <Text component="div" size="sm" style={{ whiteSpace: "pre-line" }} mb="md">
                      {q.instructions}
                    </Text>
                    <Paper withBorder p="md" radius="md" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }} mb="md">
                      <Box style={{ flex: 1 }}>
                        {chosenProject ? (
                          <>
                            <Text fw={600}>{chosenProject.title}</Text>
                            <Text size="xs" c="dimmed">
                              Updated: {new Date(chosenProject.updatedAt || chosenProject.updated_at).toLocaleString()}
                            </Text>
                          </>
                        ) : (
                          <Text c="dimmed">Belum ada project yang dipilih.</Text>
                        )}
                      </Box>
                      <Group gap="xs">
                        {chosenProject && !isLocked && (
                          <ActionIcon 
                            color="red" 
                            variant="subtle" 
                            size="lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              setQState((prev) => ({
                                ...prev,
                                [q.id]: { ...prev[q.id], finalProjectId: null, status: { error: "", success: "" } },
                              }));
                            }}
                            aria-label="Batal pilih project"
                            title="Batal pilih project"
                          >
                            <IconX size={20} />
                          </ActionIcon>
                        )}
                        <Button
                          variant="light"
                          color="cyan"
                          leftSection={<IconEye size={16} />}
                          disabled={!chosenProject}
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePreviewProject(state.finalProjectId);
                          }}
                        >
                          Lihat Detail
                        </Button>
                        <Button
                          variant="light"
                          color="blue"
                          leftSection={<IconCode size={16} />}
                          disabled={!chosenProject}
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(`/auth/dashboard/workspace/editor?projectId=${state.finalProjectId}&questionId=${q.id}${isLocked ? '&readOnly=true' : ''}`, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          Buka di Editor
                        </Button>
                        <Button
                          variant="outline"
                          disabled={isLocked}
                          onClick={(e) => {
                            e.stopPropagation();
                            openSelectProjectModal(q.id);
                          }}
                        >
                          Pilih Project
                        </Button>
                      </Group>
                    </Paper>

                    <Group justify="space-between" mb="xs">
                      {(state?.submission?.submitted_at || state?.submission?.submittedAt) && (
                        <Text size="sm" style={{ color: "#000000" }} fw={700}>
                          Terkirim: {new Date(state.submission.submitted_at || state.submission.submittedAt).toLocaleString()}
                        </Text>
                      )}
                      {state?.submission && (
                        <Badge variant="light" color={state.submission.attempts >= 3 ? "red" : "blue"} size="md" style={{ display: 'none' }}>
                          Percobaan: {state.submission.attempts || (state.submission.submitted_at || state.submission.submittedAt ? 1 : 0)} / 3
                        </Badge>
                      )}
                    </Group>
                    {/* ENABLE_AUTOSCORING = false → box breakdown nilai disembunyikan */}
                    {ENABLE_AUTOSCORING && state?.submission && (
                      <Box mt="md" p="md" style={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "2px solid #e9ecef", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
                        <Group justify="space-between" mb="sm">
                          <Text fw={900} size="lg" style={{ color: "#000000" }}>
                            Total Skor: {typeof state.submission.grade === 'number' ? (state.submission.grade > 10 ? state.submission.grade / 10 : state.submission.grade) : 0}/10
                          </Text>
                          <Text size="xs" c="dimmed" fw={500}>
                            Dinilai pada: {state.submission.gradedAt || state.submission.graded_at ? new Date(state.submission.gradedAt || state.submission.graded_at).toLocaleString() : "-"}
                          </Text>
                        </Group>
                        
                        <Group gap="xs" mb="md">
                          <Paper withBorder p="xs" radius="md" style={{ flex: 1, textAlign: "center", borderColor: "#20c997" }}>
                            <Text size="xs" style={{ color: "#000000" }} tt="uppercase" fw={900} mb={4}>Correctness</Text>
                            <Text fw={900} size="lg" c="teal">{state.submission.score_correctness ?? 0}/5</Text>
                          </Paper>
                          <Paper withBorder p="xs" radius="md" style={{ flex: 1, textAlign: "center", borderColor: "#228be6" }}>
                            <Text size="xs" style={{ color: "#000000" }} tt="uppercase" fw={900} mb={4}>Logic</Text>
                            <Text fw={900} size="lg" c="blue">{state.submission.score_logic ?? 0}/3</Text>
                          </Paper>
                          <Paper withBorder p="xs" radius="md" style={{ flex: 1, textAlign: "center", borderColor: "#be4bdb" }}>
                            <Text size="xs" style={{ color: "#000000" }} tt="uppercase" fw={900} mb={4}>Structure</Text>
                            <Text fw={900} size="lg" c="grape">{state.submission.score_structure ?? 0}/2</Text>
                          </Paper>
                        </Group>
                      </Box>
                    )}{/* end ENABLE_AUTOSCORING */}

                    {state?.status?.success && (
                      <Alert color="teal" title="Sukses" mt="md">
                        {state.status.success}
                      </Alert>
                    )}
                    {state?.status?.error && (
                      <Alert color="red" title="Error" mt="md">
                        {state.status.error}
                      </Alert>
                    )}
                    
                    <Box mt="md">
                      <Group grow align="stretch">
                        <Button
                          loading={state.submittingType === 'submit'}
                          disabled={!state.finalProjectId || isLocked || !!state.submittingType}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSubmitQuestion(q);
                          }}
                          color={isLocked ? "gray" : "blue"}
                          variant={isLocked ? "light" : "filled"}
                          leftSection={isLocked ? <IconLock size={16} /> : <IconPlayerPlay size={16} />}
                        >
                        {isLocked 
                            ? (state?.submission?.is_final ? "Jawaban sudah terkunci" : (state?.submission?.submitted_at || state?.submission?.submittedAt ? "Jawaban sudah terkunci" : "Jawaban sudah terkunci"))
                            : "Kumpulkan Jawaban"}
                        </Button>
                        
                        {!isLocked && !chosenProject && (
                          <Button 
                            variant="light" 
                            color="blue"
                            leftSection={<IconPlus size={16} />}
                            onClick={() => {
                              const newTitle = `${q.title}`;
                              const newDesc = `Workspace untuk: ${q.title}`;
                              window.open(`/auth/dashboard/workspace?newTitle=${encodeURIComponent(newTitle)}&newDesc=${encodeURIComponent(newDesc)}&questionId=${q.id}`, '_blank', 'noopener,noreferrer');
                            }}
                          >
                            Buat Workspace Baru
                          </Button>
                        )}
                      </Group>

                      {(state?.submission && !state.submission.is_final && state.submission.attempts < 3) && (
                        <Button
                          variant="filled"
                          color="teal"
                          fullWidth
                          mt="xs"
                          leftSection={<IconCheck size={16} />}
                          loading={state.submittingType === 'finalize'}
                          disabled={!!state.submittingType}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFinalizeQuestion(q);
                          }}
                          style={{ display: "none" }}
                        >
                          Sudah Puas dengan Nilainya? Kumpulkan Jawaban Secara Final
                        </Button>
                      )}
                    </Box>
                  </Accordion.Panel>
                </Accordion.Item>
              );
            })
          ) : (
            <Text c="dimmed" size="sm">
              Instruksi tidak tersedia.
            </Text>
          )}
        </Accordion>
      </Paper>

      <Group mt="xl" mb="xl">
        <Button variant="default" leftSection={<IconArrowLeft size={16} />} onClick={() => router.back()}>
          Kembali
        </Button>
      </Group>

      <Modal opened={modalOpened} onClose={modalHandlers.close} title="Pilih Project" size="lg" centered>
        <Group mb="md">
          <TextInput
            placeholder="Cari berdasarkan nama project..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.currentTarget.value)}
            style={{ flex: 1 }}
            leftSection={<IconSearch size={16} />}
          />
          <SegmentedControl
            value={sortOrder}
            onChange={(value) => {
              handleTrackInteraction(`task-page#project-sort-control`, `Ubah Urutan Project: ${value}`);
              setSortOrder(value);
            }}
            data={[
              { label: "Terbaru", value: "newest" },
              { label: "Terlama", value: "oldest" },
            ]}
          />
        </Group>
        <ScrollArea h={400}>
          {filteredAndSortedProjects.length > 0 ? (
            filteredAndSortedProjects.map((proj) => (
              <ProjectItem
                key={proj.id}
                project={proj}
                isSelected={selectedProjectId === proj.id}
                onSelect={() => handleProjectSelect(proj)}
                disabled={proj.hasSubmissions}
              />
            ))
          ) : (
            <Text c="dimmed" ta="center">
              Tidak ada project yang cocok atau semua project sudah disubmit.
            </Text>
          )}
        </ScrollArea>
        <Group justify="flex-end" mt="md">
          <Button
            variant="default"
            onClick={() => {
              handleTrackInteraction(`task-page#cancel-selection-${modalQuestionId}`, `Batal Pilih Project - Soal ${modalQuestionId}`);
              modalHandlers.close();
            }}
          >
            Batal
          </Button>
          <Button onClick={handleConfirmSelection} disabled={!selectedProjectId}>
            Pilih
          </Button>
        </Group>
      </Modal>

      {/* Modal Preview Code */}
      <Modal
        opened={previewModalOpened}
        onClose={() => setPreviewModalOpened(false)}
        title={<Text fw={700} size="lg">Preview Project: {previewProject?.title}</Text>}
        size="70%"
        centered
        radius="md"
      >
        <LoadingOverlay visible={previewLoading} />
        {previewError ? (
          <Alert color="red" icon={<IconAlertCircle />} title="Gagal Memuat Detail Project">
            {previewError}
            {previewError === "Tidak Terautentikasi" && (
              <Box mt="xs">
                <Text size="sm">Sesi Anda mungkin telah berakhir. Silakan muat ulang halaman atau login kembali.</Text>
                <Button variant="outline" color="red" size="xs" mt="xs" onClick={() => window.location.reload()}>
                  Muat Ulang Halaman
                </Button>
              </Box>
            )}
          </Alert>
        ) : (
          <Stack gap="md">
            {previewProject?.workspaces?.map((ws) => {
            let content = { files: {} };
            try {
              // Menangani jika code_content adalah string JSON atau sudah berupa objek
              content = typeof ws.code_content === 'string' 
                ? JSON.parse(ws.code_content) 
                : (ws.code_content || { files: {} });
            } catch (e) {
              console.error("Error parsing code_content:", e);
            }
            
            const fileNames = Object.keys(content.files || {});
            
            return (
              <Card key={ws.id} withBorder p="md" radius="md">
                <Text fw={700} mb="sm" size="sm" c="blue">{ws.title}</Text>
                
                {fileNames.length > 0 ? (
                  <Tabs defaultValue={fileNames[0]}>
                    <Tabs.List mb="xs">
                      {fileNames.map(name => (
                        <Tabs.Tab key={name} value={name} leftSection={<IconCode size={14} />}>
                          {name}
                        </Tabs.Tab>
                      ))}
                    </Tabs.List>

                    {fileNames.map(name => (
                      <Tabs.Panel key={name} value={name}>
                        <Stack gap="xs">
                          <Box 
                            p="md" 
                            bg="#1e1e1e" 
                            style={{ 
                              borderRadius: '8px', 
                              border: '1px solid #333',
                            }}
                          >
                            <ScrollArea.Autosize mah={300} type="always">
                              <Text 
                                component="pre" 
                                size="xs" 
                                c="#e0e0e0" 
                                style={{ 
                                  margin: 0, 
                                  fontFamily: 'Monaco, Menlo, Consolas, "Courier New", monospace',
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap'
                                }}
                              >
                                {content.files[name] || "// File kosong"}
                              </Text>
                            </ScrollArea.Autosize>
                          </Box>

                          {/* Execution Result Area */}
                          {previewExecutionResult[ws.id] && (
                            <Box mt="md">
                              <Text size="sm" fw={700} mb="xs">Detail Output Eksekusi:</Text>
                              {previewExecutionResult[ws.id].error && (
                                <Alert color="red" mb="xs" title="Error Sistem">
                                  {previewExecutionResult[ws.id].error}
                                </Alert>
                              )}
                              {previewExecutionResult[ws.id].stderr && (
                                <Box mb="xs">
                                  <Text size="xs" fw={700} c="red" mb={4} tt="uppercase">Error / Stderr:</Text>
                                  <Box p="sm" bg="#ffe3e3" style={{ borderRadius: '4px', border: '1px solid #ffa8a8' }}>
                                    <Text size="xs" c="red.9" component="pre" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                                      {previewExecutionResult[ws.id].stderr}
                                    </Text>
                                  </Box>
                                </Box>
                              )}
                              {previewExecutionResult[ws.id].stdout && (
                                <Box mb="xs">
                                  <Text size="xs" fw={700} c="dimmed" mb={4} tt="uppercase">Stdout / Output Berhasil:</Text>
                                  <Box p="sm" bg="#000" style={{ borderRadius: '4px', border: '1px solid #444' }}>
                                    <Text size="xs" c="lime" component="pre" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                                      {previewExecutionResult[ws.id].stdout}
                                    </Text>
                                  </Box>
                                </Box>
                              )}
                              {false && previewExecutionResult[ws.id].aiFeedback && (
                                <Box mt="xs" p="sm" bg="blue.0" style={{ borderRadius: '4px', border: '1px solid #a5d8ff' }}>
                                  <Text size="xs" fw={700} c="blue.9" mb={4}>Feedback AI:</Text>
                                  <Text size="xs" c="blue.9" style={{ whiteSpace: "pre-line" }}>{previewExecutionResult[ws.id].aiFeedback}</Text>
                                </Box>
                              )}
                            </Box>
                          )}

                          {(!previewExecutionResult[ws.id] && ws.last_output && previewProject?.isReadOnly) && (
                            <Box mt="xs">
                              <Text size="xs" fw={700} c="dimmed" mb={4} tt="uppercase">Last Output:</Text>
                              <Box p="sm" bg="#000" style={{ borderRadius: '4px', border: '1px solid #444' }}>
                                <Text size="xs" c="lime" component="pre" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                                  {ws.last_output}
                                </Text>
                              </Box>
                            </Box>
                          )}
                        </Stack>
                      </Tabs.Panel>
                    ))}
                  </Tabs>
                ) : (
                  <Text size="sm" c="dimmed" fs="italic">Tidak ada file di workspace ini.</Text>
                )}

                <Group justify="flex-end" mt="md">
                  <Button 
                    variant="light" 
                    color="teal" 
                    leftSection={<IconPlayerPlay size={16} />} 
                    onClick={() => handleRunPreviewCode(ws)}
                    loading={isPreviewExecuting}
                    disabled={fileNames.length === 0}
                  >
                    Jalankan Kode
                  </Button>
                </Group>
              </Card>
            );
          })}
          
          <Group justify="flex-end" mt="md">
            <Button onClick={() => setPreviewModalOpened(false)}>Tutup</Button>
          </Group>
        </Stack>
        )}
      </Modal>

    </Box>
  );
}
