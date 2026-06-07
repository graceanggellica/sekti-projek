//AUTH/DASHBOARD/QUIZ/[ID]/PAGE.JSX
"use client";

import { Container, Title, Text, Group, Button, Card, ActionIcon, Radio, Box, Progress, Paper, Grid, Loader, Alert, SimpleGrid, Modal, Tooltip, Stack, ThemeIcon, Badge, Divider, Collapse, Center } from "@mantine/core";
import { IconAlertCircle, IconInfoCircle, IconLock, IconTrophy, IconChevronLeft, IconChevronRight, IconCheck, IconHistory } from "@tabler/icons-react";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { isoDurationFromMs } from "@/lib/xapi-helpers";
import { useXapiTracking } from "@/hooks/useXapiTracking";

export default function QuizQuestionPage() {
  const router = useRouter();
  const params = useParams();
  const quizId = params.id;

  // --- PELACAKAN xAPI: Impor semua fungsi yang dibutuhkan ---
  const { isReady, trackPageView, trackInteraction, trackQuizAttempt, trackQuestionAnswered, trackQuizCompleted, trackQuizNavigated } = useXapiTracking();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [started, setStarted] = useState(false);
  const attemptIdRef = useRef(null);
  const startTimeRef = useRef(null);
  const [remainingTime, setRemainingTime] = useState(0);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showTimeUpModal, setShowTimeUpModal] = useState(false);
  const [showFinishConfirmModal, setShowFinishConfirmModal] = useState(false);
  const [showBackBlockModal, setShowBackBlockModal] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [allAttempts, setAllAttempts] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  // --- PELACAKAN xAPI: Siapkan konteks halaman ---
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  // --- PELACAKAN xAPI: Lacak saat halaman kuis ini dilihat ---
  useEffect(() => {
    if (isReady && quiz?.title) {
      trackPageView(`Pengerjaan Kuis: ${quiz.title}`, currentPageUrl);
    }
  }, [isReady, quiz?.title]);

  // Data Loading and Initialization (tidak berubah)
  useEffect(() => {
    async function loadQuiz() {
      if (!quizId) return;
      setLoading(true);
      try {
        const [metaRes, qRes, attemptsRes] = await Promise.all([
          fetch(`/api/quizzes/${quizId}`, { cache: "no-store" }),
          fetch(`/api/quizzes/${quizId}/questions?shuffle=true`, { cache: "no-store" }),
          fetch(`/api/quizAttempts?quiz_id=${quizId}&mode=all`, { cache: "no-store" })
        ]);
        if (!metaRes.ok || !qRes.ok) throw new Error("Failed to fetch quiz data");
        const meta = await metaRes.json();
        const qs = await qRes.json();
        const attemptsData = await attemptsRes.json();

        const questions = (qs?.questions || []).map((q) => ({
          id: q.id,
          type: q.type || "multiple_choice",
          question: q.text,
          options: (q.answers || []).map((a) => a.text),
          optionAnswerIds: (q.answers || []).map((a) => a.id),
        }));
        const timeLimit = Number(meta.timeLimit) || 0;
        setQuiz({ title: meta.title || "Quiz", questions, timeLimit });
        const atts = attemptsData?.attempts || [];
        setAllAttempts(atts);
        setAttemptCount(atts.length);
        setShowStartModal(true);
      } catch (error) {
        console.error(error);
        setQuiz(null);
      } finally {
        setLoading(false);
      }
    }
    loadQuiz();
  }, [quizId]);

  // Countdown Timer and Leave Prevention Effects (tidak berubah)
  useEffect(() => {
    if (!started || !quiz?.timeLimit || remainingTime <= 0) return;
    const timer = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, remainingTime, quiz?.timeLimit]);
  useEffect(() => {
    if (started) {
      window.history.pushState(null, "", window.location.href);
      const handlePopState = () => {
        window.history.pushState(null, "", window.location.href);
        handleTrackInteraction("quiz-page#back-block-modal-show", "Tampil Modal Peringatan Kembali");
        setShowBackBlockModal(true);
      };
      window.addEventListener("popstate", handlePopState);
      const handleBeforeUnload = (event) => {
        event.preventDefault();
        event.returnValue = "";
      };
      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => {
        window.removeEventListener("popstate", handlePopState);
        window.removeEventListener("beforeunload", handleBeforeUnload);
      };
    }
  }, [started]);

  // --- PELACAKAN xAPI: Helper untuk interaksi UI ---
  const handleTrackInteraction = (id, name) => {
    if (isReady) trackInteraction(id, name, currentPageUrl);
  };

  // --- Event Handlers dengan xAPI Tracking yang Diperbarui ---
  const handleStartQuiz = () => {
    handleTrackInteraction("quiz-page#start-modal-start-button", "Tombol Mulai (Modal)");
    setShowStartModal(false);
    setStarted(true);
    if (quiz?.timeLimit > 0) setRemainingTime(quiz.timeLimit);
    startTimeRef.current = Date.now();
    attemptIdRef.current = crypto.randomUUID();
    if (isReady) trackQuizAttempt(quizId, quiz.title, attemptIdRef.current, currentPageUrl);
  };

  const handleAnswerChange = (answerValue) => {
    const question = quiz.questions[currentQuestion];
    setAnswers((prev) => ({ ...prev, [question.id]: answerValue }));

    if (isReady) {
      // --- PELACAKAN xAPI: Mengambil ID dan Teks Jawaban ---
      const answerIndex = parseInt(answerValue, 10);
      const responseId = question.optionAnswerIds[answerIndex];
      const responseText = question.options[answerIndex];
      // Format response untuk menyertakan ID dan Teks, agar bisa disimpan di 'result'
      const richResponse = `ID: ${responseId} | Text: ${responseText}`;

      trackQuestionAnswered(quizId, question.id, question.question, richResponse, currentPageUrl);
    }
  };

  const navigateToQuestion = (index) => {
    handleTrackInteraction(`quiz-page#nav-icon-${index + 1}`, `Navigasi ke Soal ${index + 1}`);
    if (isReady) trackQuizNavigated(quizId, currentQuestion, index, currentPageUrl);
    setCurrentQuestion(index);
  };

  const handlePrevQuestion = () => {
    handleTrackInteraction("quiz-page#prev-question-button", "Tombol: Sebelumnya");
    navigateToQuestion(Math.max(0, currentQuestion - 1));
  };

  const handleNextQuestion = () => {
    if (isLastQuestion) {
      handleTrackInteraction("quiz-page#finish-quiz-button", "Tombol: Selesai");
      setShowFinishConfirmModal(true);
    } else {
      handleTrackInteraction("quiz-page#next-question-button", "Tombol: Selanjutnya");
      navigateToQuestion(currentQuestion + 1);
    }
  };

  const [scoreData, setScoreData] = useState(null);

  const [isReviewMode, setIsReviewMode] = useState(false);
  const [reviewData, setReviewData] = useState(null);

  const handleOpenReview = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}`);
      if (!res.ok) throw new Error("Gagal memuat pembahasan");
      const data = await res.json();
      setReviewData(data);
      setIsReviewMode(true);
      setScoreData(null); // Hide score overlay
      setCurrentQuestion(0); // Start from first question for review
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setScoreData(null);
    setIsReviewMode(false);
    setAnswers({});
    setCurrentQuestion(0);
    setRemainingTime(quiz?.timeLimit || 0);
    setShowStartModal(true);
    handleTrackInteraction("quiz-page#retry-button", "Mencoba Ulang Kuis");
  };

  const finalizeAndSubmitQuiz = async (isTimeUp = false) => {
    handleTrackInteraction("quiz-page#finalize-submit", isTimeUp ? "Finalisasi Kuis (Waktu Habis)" : "Finalisasi Kuis (Manual)");
    setStarted(false);
    setShowFinishConfirmModal(false);
    setLoading(true);

    try {
      const payload = quiz.questions
        .map((q) => ({
          question_id: q.id,
          answer_id: answers[q.id] !== undefined ? q.optionAnswerIds[answers[q.id]] : null,
        }))
        .filter((a) => a.answer_id != null);

      const durationMs = startTimeRef.current ? Date.now() - startTimeRef.current : 0;

      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload, attemptId: attemptIdRef.current }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal mengumpulkan kuis");
      }

      const result = await res.json();
      const { score = 0, max_score = 100 } = result;
      const success = score >= 70;

      if (isReady) {
        trackQuizCompleted(quizId, quiz.title, score, max_score, success, isoDurationFromMs(durationMs), currentPageUrl);
      }

      setScoreData({
        score,
        correct: result.correct || 0,
        total: quiz.questions.length,
        isSuccess: success
      });
      setAttemptCount(prev => prev + 1);

      // Fetch updated attempts to show in history
      const attRes = await fetch(`/api/quizAttempts?quiz_id=${quizId}&mode=all`, { cache: "no-store" });
      if (attRes.ok) {
        const attData = await attRes.ok ? await attRes.json() : { attempts: [] };
        setAllAttempts(attData.attempts || []);
      }
    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan saat mengumpulkan kuis. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleTimeUp = () => {
    setShowTimeUpModal(true);
    finalizeAndSubmitQuiz(true);
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Render Logic
  if (loading)
    return (
      <Container size="xl" py="md" style={{ textAlign: "center", marginTop: "20vh" }}>
        <Loader size="xl" />
      </Container>
    );
  if (!quiz)
    return (
      <Container size="xl" py="md">
        <Alert icon={<IconAlertCircle size={16} />} title="Kuis Tidak Ditemukan" color="red">
          Kuis yang diminta tidak dapat ditemukan.
        </Alert>
        <Button mt="md" onClick={() => router.push("/auth/dashboard/quiz")}>
          Kembali ke Daftar Kuis
        </Button>
      </Container>
    );
  const isLastQuestion = quiz && currentQuestion === quiz.questions.length - 1;
  const allQuestionsAnswered = quiz && Object.keys(answers).length === quiz.questions.length;
  const currentQ = quiz.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;

  // Helper to get correctness for review mode
  const getAnswerStatus = (questionId, optionIndex) => {
    if (!isReviewMode || !reviewData) return null;
    // Ensure IDs are strings for comparison
    const qData = reviewData.questions.find(q => String(q.id) === String(questionId));
    if (!qData) return null;

    const answerId = currentQ.optionAnswerIds[optionIndex];
    const ansData = qData.answers.find(a => String(a.id) === String(answerId));

    const isCorrect = ansData?.is_correct;
    const isUserChoice = String(answers[questionId]) === String(optionIndex);

    if (isCorrect) return 'correct';
    if (isUserChoice && !isCorrect) return 'wrong';
    return null;
  };

  return (
    <>
      <Container size="xl" py="xl">
        <Title order={2} mb="xl">
          {quiz.title} {isReviewMode && <Badge size="xl" color="orange" ml="md">Mode Pembahasan</Badge>}
        </Title>
        <Alert icon={<IconInfoCircle size={18} />} title={isReviewMode ? "Mode Pembahasan" : "Pesan Penting"} color={isReviewMode ? "orange" : "blue"} variant="light" mb="xl">
          <Text size="sm">
            {isReviewMode
              ? "Gunakan halaman ini untuk meninjau kembali jawaban Anda. Jawaban benar ditandai dengan warna hijau, dan jawaban salah Anda ditandai dengan warna merah."
              : "Mohon kerjakan secara mandiri dan jujurlah kepada diri sendiri. Nilai bukan segalanya, tapi etika dan attitude lah yang utama."}
          </Text>
        </Alert>
        <Grid>
          <Grid.Col span={{ base: 12, md: 2 }}>
            <Paper p="md" withBorder radius="xl" shadow="xs">
              <Text fw={700} size="xs" mb="sm" c="dimmed" style={{ textTransform: 'uppercase' }}>
                Nomor Soal
              </Text>
              <SimpleGrid cols={4} spacing="xs">
                {quiz.questions.map((_, index) => {
                  const qId = quiz.questions[index].id;
                  const isAnswered = answers[qId] !== undefined;
                  let btnColor = "gray";
                  if (currentQuestion === index) btnColor = "blue";
                  else if (isReviewMode) {
                    // In review mode, show if correct or wrong in the grid
                    const qData = reviewData?.questions.find(q => q.id === qId);
                    const userAnsId = quiz.questions[index].optionAnswerIds[parseInt(answers[qId])];
                    const isUserCorrect = qData?.answers.find(a => a.id === userAnsId)?.is_correct;
                    btnColor = isUserCorrect ? "teal" : (isAnswered ? "red" : "gray");
                  } else if (isAnswered) btnColor = "teal";

                  return (
                    <ActionIcon
                      key={index}
                      size="lg"
                      radius="md"
                      variant={currentQuestion === index ? "filled" : isAnswered ? "light" : "outline"}
                      color={btnColor}
                      onClick={() => navigateToQuestion(index)}
                    >
                      {index + 1}
                    </ActionIcon>
                  );
                })}
              </SimpleGrid>
            </Paper>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 7 }}>
            <Card shadow="sm" padding="lg" radius="xl" withBorder>
              <Group justify="space-between" mb="md">
                <Badge variant="light" color={isReviewMode ? "orange" : "blue"} radius="sm">
                  {isReviewMode ? "Hasil Soal" : "Pertanyaan"} {currentQuestion + 1}
                </Badge>
                <Text size="xs" c="dimmed" fw={500}>Minggu {quizId}</Text>
              </Group>

              <Text mb={30} size="md" fw={600} style={{ lineHeight: 1.6 }}>{currentQ.question}</Text>

              <Radio.Group value={answers[currentQ.id] || ""} onChange={!isReviewMode ? handleAnswerChange : undefined}>
                <Stack gap="xs">
                  {currentQ.options.map((option, index) => {
                    const status = getAnswerStatus(currentQ.id, index);
                    let borderColor = undefined;
                    let bgColor = 'transparent';

                    if (status === 'correct') {
                      borderColor = 'var(--mantine-color-teal-5)';
                      bgColor = 'var(--mantine-color-teal-0)';
                    } else if (status === 'wrong') {
                      borderColor = 'var(--mantine-color-red-5)';
                      bgColor = 'var(--mantine-color-red-0)';
                    } else if (answers[currentQ.id] === index.toString()) {
                      borderColor = 'var(--mantine-color-blue-4)';
                      bgColor = 'var(--mantine-color-blue-0)';
                    }

                    return (
                      <Paper
                        key={index}
                        withBorder
                        p="sm"
                        radius="lg"
                        style={{
                          cursor: isReviewMode ? 'default' : 'pointer',
                          transition: 'all 0.2s ease',
                          borderColor: borderColor,
                          backgroundColor: bgColor,
                        }}
                        onClick={!isReviewMode ? () => handleAnswerChange(index.toString()) : undefined}
                      >
                        <Group justify="space-between" wrap="nowrap">
                          <Radio
                            value={index.toString()}
                            label={<Text size="sm" fw={status ? 700 : 500} c={status === 'correct' ? 'teal.9' : status === 'wrong' ? 'red.9' : undefined}>{option}</Text>}
                            styles={{
                              radio: { cursor: isReviewMode ? 'default' : 'pointer' },
                              label: { cursor: isReviewMode ? 'default' : 'pointer', paddingLeft: 12 }
                            }}
                            readOnly={isReviewMode}
                          />
                          {status === 'correct' && <IconCheck size={18} color="var(--mantine-color-teal-6)" />}
                          {status === 'wrong' && <IconAlertCircle size={18} color="var(--mantine-color-red-6)" />}
                        </Group>
                      </Paper>
                    );
                  })}
                </Stack>
              </Radio.Group>

              {/* Bottom Navigation Buttons */}
              <Group justify="space-between" mt={40}>
                <Button
                  variant="subtle"
                  radius="xl"
                  size="sm"
                  leftSection={<IconChevronLeft size={16} />}
                  onClick={handlePrevQuestion}
                  disabled={currentQuestion === 0}
                  color="gray"
                >
                  Sebelumnya
                </Button>

                {isReviewMode ? (
                  <Button
                    radius="xl"
                    size="sm"
                    color="blue"
                    onClick={() => isLastQuestion ? router.push('/auth/dashboard/course') : navigateToQuestion(currentQuestion + 1)}
                    rightSection={isLastQuestion ? undefined : <IconChevronRight size={18} />}
                  >
                    {isLastQuestion ? "Selesai Meninjau" : "Selanjutnya"}
                  </Button>
                ) : (
                  <Tooltip
                    label="Harap jawab semua soal terlebih dahulu"
                    color="red"
                    withArrow
                    disabled={!isLastQuestion || allQuestionsAnswered}
                  >
                    <Box>
                      <Button
                        radius="xl"
                        size="sm"
                        color="teal"
                        variant="filled"
                        rightSection={isLastQuestion ? <IconCheck size={18} /> : <IconChevronRight size={18} />}
                        onClick={handleNextQuestion}
                        disabled={!started || (isLastQuestion && !allQuestionsAnswered)}
                      >
                        {isLastQuestion ? "Selesaikan Kuis" : "Selanjutnya"}
                      </Button>
                    </Box>
                  </Tooltip>
                )}
              </Group>
            </Card>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 3 }}>
            <Stack gap="md">
              <Card shadow="sm" padding="lg" radius="xl" withBorder>
                <Text size="xs" c="dimmed" mb={12} fw={800} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Sisa Waktu</Text>
                <Group align="flex-end" gap={4}>
                  <Text fw={900} size="xl" style={{ fontSize: 28, lineHeight: 1 }}>
                    {quiz.timeLimit > 0 ? formatTime(remainingTime) : "∞"}
                  </Text>
                  <Text size="xs" c="dimmed" mb={4} fw={600}>MENIT</Text>
                </Group>
                <Progress
                  value={(remainingTime / quiz.timeLimit) * 100}
                  size="xs"
                  mt="md"
                  color={remainingTime < 60 ? 'red' : 'teal'}
                  radius="xl"
                />
              </Card>

              <Card shadow="sm" padding="lg" radius="xl" withBorder>
                <Text size="xs" c="dimmed" mb={12} fw={800} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Progres</Text>
                <Group justify="space-between" mb={8}>
                  <Text fw={800} size="sm">{Math.round(progress)}%</Text>
                  <Text size="xs" c="dimmed">{currentQuestion + 1} / {quiz.questions.length} Soal</Text>
                </Group>
                <Progress value={progress} size="md" radius="xl" color="blue" animated />
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>
      </Container>
      {/* Modals with Tracking */}
      <Modal opened={showStartModal} onClose={() => router.back()} title="Mulai Kuis" centered closeOnClickOutside={false}>
        <Text mb="md">
          Anda akan memulai kuis: {quiz.title}. Waktu pengerjaan adalah {quiz.timeLimit > 0 ? `${quiz.timeLimit / 60} menit` : "tanpa batas"}. Apakah Anda siap?
        </Text>
        <Group justify="end">
          <Button
            variant="default"
            onClick={() => {
              handleTrackInteraction("quiz-page#start-modal-cancel-button", "Tombol Batal (Modal Mulai)");
              router.back();
            }}
          >
            Batal
          </Button>
          <Button color="teal" onClick={handleStartQuiz}>
            Mulai
          </Button>
        </Group>
      </Modal>
      <Modal opened={showTimeUpModal} onClose={() => { }} title="Waktu Habis!" centered withCloseButton={false}>
        <Text>Waktu pengerjaan kuis telah berakhir. Jawaban Anda akan dikumpulkan secara otomatis.</Text>
      </Modal>
      <Modal opened={showFinishConfirmModal} onClose={() => setShowFinishConfirmModal(false)} title="Selesaikan Kuis?" centered>
        <Text mb="md">Apakah Anda yakin ingin menyelesaikan dan mengumpulkan jawaban Anda sekarang?</Text>
        <Group justify="end">
          <Button
            variant="default"
            onClick={() => {
              handleTrackInteraction("quiz-page#finish-modal-cancel-button", "Tombol Batal (Modal Selesai)");
              setShowFinishConfirmModal(false);
            }}
          >
            Batal
          </Button>
          <Button color="teal" onClick={() => finalizeAndSubmitQuiz(false)}>
            Ya, Selesaikan
          </Button>
        </Group>
      </Modal>
      <Modal
        opened={showBackBlockModal}
        onClose={() => setShowBackBlockModal(false)}
        title={
          <Group gap="xs">
            <IconLock size={20} />
            <Text fw={500}>Peringatan</Text>
          </Group>
        }
        centered
        withCloseButton={false}
      >
        <Text>Anda tidak dapat kembali ke halaman sebelumnya selama kuis sedang berlangsung.</Text>
        <Group justify="end" mt="md">
          <Button
            onClick={() => {
              handleTrackInteraction("quiz-page#back-block-modal-ok-button", "Tombol Saya Mengerti (Modal Peringatan Kembali)");
              setShowBackBlockModal(false);
            }}
          >
            Saya Mengerti
          </Button>
        </Group>
      </Modal>
      {/* --- Score Overlay (Premium Results) --- */}
      {scoreData && (
        <Box
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(255, 255, 255, 0.9)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <Card
            shadow="xl"
            radius={32}
            p={40}
            style={{
              width: '100%',
              maxWidth: 500,
              textAlign: 'center',
              border: '1px solid var(--mantine-color-gray-2)'
            }}
          >
            <Stack align="center" gap="xl">
              <Box style={{ position: 'relative' }}>
                <ThemeIcon
                  size={100}
                  radius={100}
                  variant="gradient"
                  gradient={{ from: 'teal', to: 'green', deg: 135 }}
                  style={{ boxShadow: '0 20px 40px rgba(20, 184, 166, 0.3)' }}
                >
                  <IconTrophy size={50} />
                </ThemeIcon>
              </Box>

              <Box>
                <Text fw={900} size="xl" style={{ fontSize: 32, letterSpacing: -1 }} mb={4}>
                  Kuis Selesai!
                </Text>
                <Text size="sm" c="dimmed" fw={500}>Selamat, Anda telah menyelesaikan kuis ini</Text>
              </Box>

              <Paper
                py={24}
                px={40}
                radius={24}
                style={{
                  background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                  border: '2px dashed #4ade80',
                  width: '100%'
                }}
              >
                <Text size="xs" fw={800} c="green.9" mb={8} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>Nilai Anda</Text>
                <Text fw={900} style={{ fontSize: 64, lineHeight: 1, color: '#065f46' }}>
                  {scoreData.score}
                </Text>
                <Text size="10px" c="green.8" fw={600} mt={4}>Percobaan {attemptCount} / 3</Text>
              </Paper>

              {/* History Section Trigger & Content */}
              {allAttempts.length > 0 && (
                <Box w="100%" mt="xs">
                  <Collapse in={showHistory}>
                    <Group justify="space-between" align="center" mb={4}>
                      <Text size="xs" fw={700} c="dimmed">Riwayat Percobaan</Text>
                      <ActionIcon 
                        variant="subtle" 
                        color="blue" 
                        size="xs" 
                        onClick={() => setShowHistory(false)}
                      >
                        <IconHistory size={14} />
                      </ActionIcon>
                    </Group>
                    <Divider mb="xs" />
                    
                    <Stack gap={4} style={{ maxHeight: 150, overflowY: 'auto', padding: '0 8px' }}>
                      {allAttempts.map((att, i) => {
                        const dateStr = att.finished_at ? new Date(att.finished_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
                        const dur = att.started_at && att.finished_at 
                          ? Math.floor((new Date(att.finished_at) - new Date(att.started_at)) / 1000)
                          : 0;
                        const m = Math.floor(dur / 60);
                        const s = dur % 60;
                        
                        return (
                          <Group key={att.id} justify="space-between" p="xs" style={{ borderBottom: '1px solid var(--mantine-color-gray-1)' }}>
                            <Box style={{ textAlign: 'left' }}>
                              <Text size="10px" fw={700}>Percobaan {allAttempts.length - i}</Text>
                              <Text size="9px" c="dimmed">{dateStr} • {m}m {s}s</Text>
                            </Box>
                            <Badge variant="light" color={att.score >= 70 ? "teal" : "orange"} size="xs">
                              Skor: {att.score}
                            </Badge>
                          </Group>
                        );
                      })}
                    </Stack>
                  </Collapse>

                  {!showHistory && (
                    <Group justify="flex-end">
                      <ActionIcon 
                        variant="light" 
                        color="blue" 
                        radius="xl"
                        onClick={() => setShowHistory(true)}
                        title="Lihat Riwayat"
                      >
                        <IconHistory size={16} />
                      </ActionIcon>
                    </Group>
                  )}
                </Box>
              )}

              <SimpleGrid cols={2} w="100%">
                <Box>
                  <Text size="xs" c="dimmed" fw={700} mb={4}>BENAR</Text>
                  <Text fw={800} size="xl" c="teal.7">{scoreData.correct} / {scoreData.total}</Text>
                </Box>
                <Box>
                  <Text size="xs" c="dimmed" fw={700} mb={4}>STATUS</Text>
                  <Badge
                    variant="filled"
                    color={scoreData.isSuccess ? 'teal' : 'orange'}
                    size="lg"
                    radius="md"
                  >
                    {scoreData.isSuccess ? 'LULUS' : 'REMIDI'}
                  </Badge>
                </Box>
              </SimpleGrid>

              <Stack w="100%" gap="xs">
                <Group grow gap="md">
                  <Button
                    size="md"
                    radius="xl"
                    variant="light"
                    color="blue"
                    onClick={handleOpenReview}
                  >
                    Pembahasan
                  </Button>

                  {(!scoreData.isSuccess && attemptCount < 3) && (
                    <Button
                      size="md"
                      radius="xl"
                      variant="filled"
                      color="orange"
                      onClick={handleRetry}
                      leftSection={<IconAlertCircle size={18} />}
                    >
                      Ulangi ({3 - attemptCount} Sisa)
                    </Button>
                  )}
                </Group>

                <Button
                  fullWidth
                  size="md"
                  radius="xl"
                  variant="gradient"
                  gradient={{ from: 'teal', to: 'green' }}
                  onClick={() => router.push('/auth/dashboard/course')}
                >
                  Selesai
                </Button>
              </Stack>
            </Stack>
          </Card>
        </Box>
      )}
    </>
  );
}
