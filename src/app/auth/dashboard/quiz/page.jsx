// src/app/auth/dashboard/quiz/page.jsx
"use client";

import { Container, Title, Box, LoadingOverlay, SimpleGrid, Card, Group, Badge, Text, Button, Paper, Stack, Progress, Modal, Alert, Divider, Collapse, ActionIcon, Center } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { ThemeIcon } from "@mantine/core";
import { useMantineTheme } from "@mantine/core"; // Impor hook untuk tema
import {
  IconHistory, IconSchool, IconEye, IconPlayerPlay,
  IconCalendarEvent, IconCalendarDue, IconLock, IconCircleX,
  IconCheck, IconInfoCircle, IconAlertCircle, IconStar
} from "@tabler/icons-react";

export default function QuizPage() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showingScore, setShowingScore] = useState(null);
  const [scoreHistory, setScoreHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const canvasRef = useRef(null);

  // ✨ Indefinite Star Rain confetti for perfect score (with yellow, green, white, blue, and red stars)
  useEffect(() => {
    if (!showingScore || showingScore.score < 100) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // Handle resize dynamically so stars fall across the full viewport
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);
    handleResize();

    const colors = [
      "#fbbf24", "#f59e0b", "#fcd34d", // Gold/Kuning
      "#3b82f6", "#60a5fa",            // Biru
      "#ef4444", "#f87171",            // Merah
      "#20c997",                       // Teal Sekti
      "#ffffff",                       // Putih
      "#fb923c"                        // Oranye
    ];
    const TOTAL = 125;
    const stars = Array.from({ length: TOTAL }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      size: 8 + Math.random() * 14,
      speed: 2.5 + Math.random() * 4,
      spin: (Math.random() - 0.5) * 0.15,
      angle: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 1.2,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: 0.85 + Math.random() * 0.15,
    }));

    const drawStar = (ctx, x, y, size, angle, color, opacity) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerAngle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const innerAngle = outerAngle + (2 * Math.PI) / 10;
        const outer = size;
        const inner = size * 0.42;
        if (i === 0) ctx.moveTo(Math.cos(outerAngle) * outer, Math.sin(outerAngle) * outer);
        else ctx.lineTo(Math.cos(outerAngle) * outer, Math.sin(outerAngle) * outer);
        ctx.lineTo(Math.cos(innerAngle) * inner, Math.sin(innerAngle) * inner);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    let animId;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach(s => {
        s.y += s.speed;
        s.x += s.drift;
        s.angle += s.spin;
        if (s.y > canvas.height + 20) {
          s.y = -20;
          s.x = Math.random() * canvas.width;
        }
        drawStar(ctx, s.x, s.y, s.size, s.angle, s.color, s.opacity);
      });
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [showingScore?.score, showingScore?.id]);

  const { isReady, trackPageView, trackInteraction, trackQuizAttempt } = useXapiTracking();
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  useEffect(() => {
    if (isReady) {
      trackPageView("Daftar Kuis", currentPageUrl);
    }
  }, [isReady]);

  useEffect(() => {
    if (showingScore?.id) {
      fetch(`/api/quizAttempts?quiz_id=${showingScore.id}&mode=all`)
        .then(res => res.json())
        .then(data => setScoreHistory(data.attempts || []))
        .catch(() => setScoreHistory([]));
    } else {
      setScoreHistory([]);
    }
  }, [showingScore?.id]);

  useEffect(() => {
    async function fetchQuizDataWithAttempts() {
      setIsLoading(true);
      try {
        const [quizzesRes, attemptsRes] = await Promise.all([fetch("/api/quizzes", { cache: "no-store" }), fetch("/api/quizAttempts", { cache: "no-store" })]);

        if (!quizzesRes.ok) throw new Error("Gagal mengambil data kuis.");
        if (!attemptsRes.ok) throw new Error("Gagal mengambil riwayat pengerjaan kuis.");

        const quizzesData = await quizzesRes.json();
        const attemptsData = await attemptsRes.json();

        const allQuizzes = Array.isArray(quizzesData.quizzes) ? quizzesData.quizzes : [];
        const allAttempts = Array.isArray(attemptsData.attempts) ? attemptsData.attempts : [];

        const attemptsMap = new Map(allAttempts.map((attempt) => [attempt.quiz_id, attempt]));

        const quizzesWithStatus = allQuizzes.map((quiz) => {
          const quizAttempts = allAttempts.filter(a => a.quiz_id === quiz.id);
          const latestAttempt = quizAttempts[0]; // because it's sorted by date desc
          return {
            ...quiz,
            status: latestAttempt?.status === "SUBMITTED" ? "completed" : "available",
            score: latestAttempt?.score ?? null,
            userAnswers: latestAttempt?.user_answers ?? null,
            attemptCount: quizAttempts.length
          };
        });

        setQuizzes(quizzesWithStatus);
      } catch (error) {
        console.error(error);
        setQuizzes([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchQuizDataWithAttempts();
  }, []);

  const handleTrackInteraction = (id, name) => {
    if (isReady) trackInteraction(id, name, currentPageUrl);
  };

  const startQuiz = (quiz) => {
    if (isReady && quiz?.id && quiz?.title) {
      const elementId = `quiz-list#start-quiz-button-${quiz.id}`;
      const elementName = `Tombol Mulai Kuis: ${quiz.title}`;
      trackInteraction(elementId, elementName, currentPageUrl);
      const attemptId = crypto.randomUUID();
      trackQuizAttempt(quiz.id, quiz.title, attemptId, currentPageUrl);
    }
    router.push(`/auth/dashboard/quiz/${quiz.id}`);
  };

  const [reviewingQuiz, setReviewingQuiz] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [loadingReview, setLoadingReview] = useState(false);

  const openReview = async (quiz) => {
    setLoadingReview(true);
    setReviewingQuiz(quiz); // this quiz already has .userAnswers
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}`);
      if (!res.ok) throw new Error("Gagal mengambil data pembahasan");
      const data = await res.json();
      setReviewData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReview(false);
    }
  };

  return (
    <Box
      style={{
        minHeight: "100vh",
        paddingTop: "40px",
        paddingBottom: "40px"
      }}
    >
      <Container size="xl">
        <Box pos="relative" mih="70vh">
          <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />
          {!isLoading && (
            <>
              <Title order={2} mb="xl">
                Daftar Kuis
              </Title>
              <QuizGrid
                quizzes={quizzes}
                onStartQuiz={startQuiz}
                onShowScore={(quiz) => {
                  handleTrackInteraction(`quiz-list#view-score-button-${quiz.id}`, `Tombol Lihat Nilai: ${quiz.title}`);
                  setShowingScore(quiz);
                }}
              />
            </>
          )}
        </Box>

        {/* ✨ Perfect Score Star Rain Canvas */}
        <canvas
          ref={canvasRef}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            pointerEvents: "none",
            width: "100vw",
            height: "100vh",
          }}
        />

        {showingScore && (
          <Box
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 2000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(15, 23, 42, 0.8)",
              backdropFilter: "blur(8px)",
            }}
            onClick={() => setShowingScore(null)}
          >
            <Card
              shadow="xl"
              padding={40}
              radius={32}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 400,
                background: "white",
                textAlign: "center",
                overflow: "visible",
                position: "relative"
              }}
            >
              {/* Dekorasi Atas - Trophy + Arc Stars */}
              {(() => {
                const score = typeof showingScore?.score === "number" ? showingScore.score : 0;
                let starCount = 0;
                if (score >= 90) starCount = 3;
                else if (score >= 80) starCount = 2;
                else if (score >= 70) starCount = 1;

                // Container: 240x180px
                // Trophy circle center: (120, 140) — 100px circle at bottom center
                // Arc radius: 90px, 3 stars at 30° intervals above trophy
                // Angles (screen coords, 0=right, clockwise): 270°=up, 210°=upper-left, 330°=upper-right
                const cx = 120, cy = 140, r = 90;
                const angles = [210, 270, 330]; // degrees, clockwise from right
                const starSizes = [40, 48, 40]; // left, center, right
                const starPositions = angles.map((deg, i) => {
                  const rad = (deg * Math.PI) / 180;
                  const halfSize = starSizes[i] / 2;
                  return {
                    left: Math.round(cx + r * Math.cos(rad) - halfSize),
                    top: Math.round(cy + r * Math.sin(rad) - halfSize),
                  };
                });

                return (
                  <Box style={{
                    position: "absolute",
                    top: -140,
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: 240,
                    height: 190,
                    pointerEvents: "none",
                  }}>
                    <style dangerouslySetInnerHTML={{
                      __html: `
                    @keyframes popStar {
                      0%   { transform: scale(0) rotate(-60deg); opacity: 0; }
                      60%  { transform: scale(1.4) rotate(15deg); opacity: 1; }
                      80%  { transform: scale(0.88) rotate(-5deg); }
                      100% { transform: scale(1) rotate(0deg); opacity: 1; }
                    }
                    @keyframes twinkle {
                      0%, 100% { filter: drop-shadow(0 4px 14px rgba(251,191,36,0.8)) brightness(1); }
                      45%      { filter: drop-shadow(0 4px 24px rgba(251,191,36,1.0)) brightness(1.4); }
                      60%      { filter: drop-shadow(0 2px 6px rgba(251,191,36,0.35)) brightness(0.85); }
                    }
                    .star-inactive {
                      position: absolute;
                      opacity: 0.2;
                    }
                  `}} />

                    {/* Stars in arc */}
                    {starPositions.map((pos, idx) => {
                      const isActive = (idx + 1) <= starCount;
                      const popDelay = 0.1 + idx * 0.2;
                      const twinkleDelay = popDelay + 0.7;
                      return (
                        <Box
                          key={idx}
                          className={isActive ? undefined : "star-inactive"}
                          style={{
                            position: "absolute",
                            left: pos.left,
                            top: pos.top,
                            animation: isActive
                              ? `popStar 0.6s cubic-bezier(0.34,1.56,0.64,1) ${popDelay}s forwards, twinkle 1.8s ease-in-out ${twinkleDelay}s infinite`
                              : undefined,
                            opacity: isActive ? 0 : undefined,
                          }}
                        >
                          <IconStar
                            size={starSizes[idx]}
                            fill={isActive ? "#fbbf24" : "none"}
                            color={isActive ? "#d97706" : "#cbd5e1"}
                          />
                        </Box>
                      );
                    })}

                    {/* Trophy circle */}
                    <Box style={{
                      position: "absolute",
                      bottom: 0,
                      left: "50%",
                      transform: "translateX(-50%)",
                      backgroundColor: "#fbbf24",
                      width: 100,
                      height: 100,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 10px 25px -5px rgba(251, 191, 36, 0.5)",
                      border: "8px solid white",
                    }}>
                      <IconSchool size={48} color="white" />
                    </Box>
                  </Box>
                );
              })()}

              <Stack gap="xs" mt={80}>
                <Text fw={900} size="xl" style={{ color: "#1e293b" }}>Selamat!</Text>
                <Text size="sm" c="dimmed" fw={500}>Anda telah menyelesaikan kuis</Text>
                <Text size="md" fw={700} c="blue.7" mb="xs">"{showingScore.title}"</Text>



                <Box
                  py={20}
                  style={{
                    borderRadius: 24,
                    background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
                    border: "2px dashed #4ade80"
                  }}
                >
                  <Text size="sm" fw={800} c="teal.8" tt="uppercase" letterSpacing={1}>Skor Akhir Anda</Text>
                  <Text style={{ fontSize: 80, fontWeight: 900, color: "#059669", lineHeight: 1.1 }}>
                    {typeof showingScore.score === "number" ? showingScore.score : 0}
                  </Text>
                  <Text size="10px" c="teal.8" fw={600} mt={4} style={{ display: 'none' }}>Percobaan {showingScore.attemptCount} / 3</Text>
                </Box>

                {/* History Section - Displayed Directly */}
                {scoreHistory.length > 0 && (
                  <Box w="100%" mt="md" style={{ display: 'none' }}>
                    <Group justify="space-between" align="center" mb={4}>
                      <Text size="xs" fw={700} c="dimmed">Riwayat Percobaan</Text>
                      <Badge variant="light" color="teal" size="xs">
                        {scoreHistory.length} Percobaan
                      </Badge>
                    </Group>
                    <Divider mb="xs" />

                    <Stack gap={4} style={{ maxHeight: 150, overflowY: 'auto', padding: '0 4px' }}>
                      {scoreHistory.map((att, i) => {
                        const dateStr = att.finished_at ? new Date(att.finished_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
                        const dur = att.started_at && att.finished_at
                          ? Math.floor((new Date(att.finished_at) - new Date(att.started_at)) / 1000)
                          : 0;
                        const m = Math.floor(dur / 60);
                        const s = dur % 60;

                        return (
                          <Group key={att.id} justify="space-between" p="xs" style={{ borderBottom: '1px solid var(--mantine-color-gray-1)' }}>
                            <Box style={{ textAlign: 'left' }}>
                              <Text size="10px" fw={700}>Percobaan {scoreHistory.length - i}</Text>
                              <Text size="9px" c="dimmed">{dateStr} • {m}m {s}s</Text>
                            </Box>
                            <Badge variant="light" color={att.score >= 70 ? "teal" : "orange"} size="xs">
                              Skor: {att.score}
                            </Badge>
                          </Group>
                        );
                      })}
                    </Stack>
                  </Box>
                )}

                <Stack w="100%" gap="xs">
                  <Group grow gap="md">
                    <Button
                      radius="xl"
                      size="md"
                      variant="light"
                      color="blue"
                      style={{ display: 'none' }}
                      onClick={() => {
                        openReview(showingScore);
                        setShowingScore(null);
                      }}
                    >
                      Pembahasan
                    </Button>

                    {/* Retry button if failed and attempts < 3 */}
                    {(() => {
                      const quizDeadlinePassed = showingScore.deadline ? new Date() > new Date(showingScore.deadline) : false;
                      if (showingScore.score < 70 && showingScore.attemptCount < 3 && !quizDeadlinePassed) {
                        return (
                          <Button
                            radius="xl"
                            size="md"
                            color="orange"
                            onClick={() => {
                              startQuiz(showingScore);
                              setShowingScore(null);
                            }}
                            leftSection={<IconAlertCircle size={18} />}
                          >
                            Ulangi Kuis
                          </Button>
                        );
                      }
                      if (showingScore.score < 70 && showingScore.attemptCount < 3 && quizDeadlinePassed) {
                        return (
                          <Button
                            radius="xl"
                            size="md"
                            color="gray"
                            variant="light"
                            disabled
                            leftSection={<IconAlertCircle size={18} />}
                          >
                            Kuis Ditutup
                          </Button>
                        );
                      }
                      return null;
                    })()}
                  </Group>

                  <Button
                    fullWidth
                    radius="xl"
                    size="md"
                    variant="gradient"
                    gradient={{ from: 'teal', to: 'green' }}
                    onClick={() => setShowingScore(null)}
                  >
                    Selesai
                  </Button>
                </Stack>
              </Stack>
            </Card>
          </Box>
        )}

        {/* Modal Pembahasan */}
        <Modal
          opened={!!reviewingQuiz}
          onClose={() => {
            setReviewingQuiz(null);
            setReviewData(null);
          }}
          title={
            <Group gap="sm" py={4}>
              <ThemeIcon color="blue" variant="filled" radius="xl" size="lg">
                <IconInfoCircle size={20} />
              </ThemeIcon>
              <Box>
                <Text fw={800} size="lg" style={{ letterSpacing: -0.5 }}>Pembahasan Kuis</Text>
                <Text size="xs" c="dimmed" fw={500}>{reviewingQuiz?.title}</Text>
              </Box>
            </Group>
          }
          size="70%"
          radius={32}
          yOffset={100}
          styles={{
            header: {
              borderBottom: '1px solid var(--mantine-color-gray-2)',
              marginBottom: '32px',
              padding: '24px 32px'
            },
            body: {
              padding: '0 32px 32px 32px'
            }
          }}
        >
          <LoadingOverlay visible={loadingReview} />
          {reviewData && (
            <Stack gap="md">
              <Alert color="blue" variant="light" radius="md">
                <Text size="xs">
                  Berikut adalah daftar pertanyaan beserta kunci jawaban yang benar. Gunakan ini untuk meninjau kembali materi yang telah Anda kerjakan.
                </Text>
              </Alert>

              {reviewData.questions.map((q, idx) => (
                <Paper key={q.id} withBorder p="md" radius="md">
                  <Group justify="space-between" mb="xs">
                    <Badge variant="filled" color="gray" size="sm">Soal {idx + 1}</Badge>
                  </Group>
                  <Text fw={600} mb="md">{q.question_text}</Text>

                  <Stack gap="xs">
                    {q.answers.map((ans) => {
                      const userAns = Array.isArray(reviewingQuiz?.userAnswers)
                        ? reviewingQuiz.userAnswers.find(ua => String(ua.question_id) === String(q.id))
                        : null;
                      const isUserPick = userAns && String(userAns.answer_id) === String(ans.id);
                      const isCorrect = ans.is_correct;

                      let borderColor = 'var(--mantine-color-gray-2)';
                      let bgColor = 'transparent';
                      if (isCorrect) {
                        borderColor = 'var(--mantine-color-teal-4)';
                        bgColor = 'var(--mantine-color-teal-0)';
                      } else if (isUserPick && !isCorrect) {
                        borderColor = 'var(--mantine-color-red-4)';
                        bgColor = 'var(--mantine-color-red-0)';
                      }

                      return (
                        <Box
                          key={ans.id}
                          p="xs"
                          style={{
                            borderRadius: '8px',
                            border: `1px solid ${borderColor}`,
                            backgroundColor: bgColor,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px'
                          }}
                        >
                          {isCorrect ? (
                            <ThemeIcon color="teal" size="sm" radius="xl">
                              <IconCheck size={12} />
                            </ThemeIcon>
                          ) : isUserPick ? (
                            <ThemeIcon color="red" size="sm" radius="xl">
                              <IconAlertCircle size={12} />
                            </ThemeIcon>
                          ) : (
                            <Box style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--mantine-color-gray-3)' }} />
                          )}
                          <Text size="sm" c={isCorrect ? "teal.9" : isUserPick ? "red.9" : "dimmed"} fw={isCorrect || isUserPick ? 700 : 400}>
                            {ans.answer_text}
                          </Text>
                        </Box>
                      );
                    })}
                  </Stack>
                </Paper>
              ))}

              <Button fullWidth mt="md" radius="md" onClick={() => setReviewingQuiz(null)}>
                Tutup Pembahasan
              </Button>
            </Stack>
          )}
        </Modal>
      </Container>
    </Box>
  );
}


function QuizGrid({ quizzes, onStartQuiz, onShowScore }) {
  if (!Array.isArray(quizzes) || quizzes.length === 0) {
    return (
      <Paper withBorder radius="md" p="xl" ta="center">
        <Text c="dimmed">Belum ada kuis yang tersedia untuk kelas Anda.</Text>
      </Paper>
    );
  }

  const formatDateForPill = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString)
      .toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
      .replace(/\s/g, " ")
      .replace("pukul", "");
  };

  const getQuizStatusInfo = (quiz) => {
    if (quiz.status === "completed") {
      return { label: "SELESAI", color: "teal.8" };
    }
    if (!quiz.startTime || !quiz.deadline) {
      return { label: "BELUM TERJADWAL", color: "gray.5" };
    }
    const now = new Date();
    const startTime = new Date(quiz.startTime);
    const deadline = new Date(quiz.deadline);

    if (now < startTime) {
      return { label: "BELUM DIBUKA", color: "gray.6" };
    }
    if (now > deadline) {
      return { label: "TERLAMBAT MENGERJAKAN", color: "red.8" };
    }
    return { label: "BELUM DIKERJAKAN", color: "blue.7" };
  };

  // --- FUNGSI BARU UNTUK LOGIKA TOMBOL ---
  const renderQuizButton = (quiz) => {
    // 1. Prioritas utama: jika kuis sudah selesai, tampilkan "Lihat Nilai"
    if (quiz.status === "completed") {
      return (
        <Button color="teal" variant="light" fullWidth leftSection={<IconEye size={16} />} onClick={() => onShowScore(quiz)}>
          Lihat Nilai
        </Button>
      );
    }

    // 2. Cek apakah ada jadwal
    if (!quiz.startTime || !quiz.deadline) {
      return (
        <Button disabled fullWidth variant="light" color="gray" leftSection={<IconLock size={16} />}>
          Belum Terjadwal
        </Button>
      );
    }

    // 3. Cek logika berdasarkan tanggal
    const now = new Date();
    const startTime = new Date(quiz.startTime);
    const deadline = new Date(quiz.deadline);

    if (now < startTime) {
      return (
        <Button disabled fullWidth leftSection={<IconLock size={16} />}>
          Belum Dibuka
        </Button>
      );
    }

    if (now > deadline) {
      return (
        <Button
          variant="light"
          color="red"
          fullWidth
          leftSection={<IconCircleX size={16} />}
          radius="md"
          style={{ cursor: "not-allowed", opacity: 0.8 }}
        >
          SUDAH DITUTUP
        </Button>
      );
    }

    // 4. Jika semua kondisi di atas tidak terpenuhi, kuis aktif
    return (
      <Button color="teal" fullWidth leftSection={<IconPlayerPlay size={16} />} onClick={() => onStartQuiz(quiz)}>
        Mulai Kuis
      </Button>
    );
  };

  // group quizzes by week for list ordering
  // sort quizzes so that those belonging to lower-numbered weeks appear first
  const sortedQuizzes = [...quizzes].sort((a, b) => {
    const oa = a.weeks && a.weeks[0] && typeof a.weeks[0].order === 'number' ? a.weeks[0].order : Infinity;
    const ob = b.weeks && b.weeks[0] && typeof b.weeks[0].order === 'number' ? b.weeks[0].order : Infinity;
    if (oa !== ob) return oa - ob;
    // fallback to start time ordering
    return new Date(a.startTime) - new Date(b.startTime);
  });

  const grouped = sortedQuizzes.reduce((acc, quiz) => {
    const title = Array.isArray(quiz.weeks) && quiz.weeks.length > 0
      ? quiz.weeks[0].title || `Week ${quiz.weeks[0].order || quiz.weeks[0].id}`
      : "";
    if (!acc[title]) acc[title] = [];
    acc[title].push(quiz);
    return acc;
  }, {});

  const sections = Object.entries(grouped);

  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
      {sortedQuizzes.map((quiz) => {
        const timeLimit = quiz.timeLimit > 0 ? `${Math.ceil(quiz.timeLimit / 60)} menit` : "Tanpa batas waktu";

        // Menentukan label Week
        const weekLabel = Array.isArray(quiz.weeks) && quiz.weeks.length > 0
          ? `Week ${quiz.weeks[0].order || quiz.weeks[0].id}`
          : "";

        return (
          <Card
            key={quiz.id}
            shadow="sm"
            padding="lg"
            radius="lg"
            withBorder
            style={{
              display: "flex",
              flexDirection: "column",
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
              background: 'linear-gradient(135deg, #f5f9ff 0%, #f2fcf8 100%)',
              backdropFilter: "blur(10px)",
              border: "1px solid #e2edf8",
              cursor: "pointer"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-8px)";
              e.currentTarget.style.boxShadow = "0 15px 30px rgba(34, 139, 230, 0.04), 0 10px 10px -5px rgba(18, 184, 134, 0.02)";
              e.currentTarget.style.borderColor = "#a5cbf7";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "var(--mantine-shadow-sm)";
              e.currentTarget.style.borderColor = "#e2edf8";
            }}
          >
            <Box mb="xs">
              {weekLabel && (
                <Text size="10px" fw={800} c="dimmed" tt="uppercase" mb={2} letterSpacing={0.5}>
                  {weekLabel}
                </Text>
              )}
              <Title order={5} mb={4} style={{ lineHeight: 1.2 }}>
                {quiz.title}
              </Title>
              {(() => {
                const status = getQuizStatusInfo(quiz);
                return (
                  <Badge variant="light" color={status.color} tt="uppercase" fw={800} size="xs">
                    {status.label}
                  </Badge>
                );
              })()}
            </Box>

            <Text size="xs" c="dimmed" mb="xs">
              Waktu: <strong>{timeLimit}</strong> | Soal: <strong>{quiz.totalQuestions}</strong>
            </Text>

            <Group justify="space-between" mb="xs">
              <Badge variant="light" color="blue" size="xs" leftSection={<IconCalendarEvent size={12} />}>
                {formatDateForPill(quiz.startTime)}
              </Badge>
              {(() => {
                const deadline = new Date(quiz.deadline);
                const now = new Date();
                const diffHours = (deadline - now) / (1000 * 60 * 60);
                const diffDays = Math.ceil(diffHours / 24);
                let badgeColor = "green";
                if (diffHours < 0 || diffDays <= 2) badgeColor = "red";
                else if (diffDays <= 7) badgeColor = "orange";

                return (
                  <Badge variant="light" color={badgeColor} size="xs" leftSection={<IconCalendarDue size={12} />}>
                    {formatDateForPill(quiz.deadline)}
                  </Badge>
                );
              })()}
            </Group>

            <Box mb="xs">
              <Group justify="space-between" mb={4}>
                <Text size="10px" c="dimmed">
                  Progress
                </Text>
                <Text size="10px" c="dimmed">
                  {quiz.status === "completed" ? 100 : 0}%
                </Text>
              </Group>
              <Progress value={quiz.status === "completed" ? 100 : 0} size="xs" radius="xl" color={quiz.status === "completed" ? "teal" : "gray"} />
            </Box>

            <Box mt="auto" pt="sm">{renderQuizButton(quiz)}</Box>
          </Card>
        );
      })}
    </SimpleGrid>
  );
}
