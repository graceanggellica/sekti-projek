//auth/dashboard/course/week/[week]/page.jsx
"use client";
import {
  Container, Title, Text, Card, Group, Badge, Button,
  Box, Progress, LoadingOverlay, SimpleGrid, Stack, Breadcrumbs, Anchor,
  Modal, Alert, ThemeIcon, Paper, Divider
} from "@mantine/core";
import {
  IconBook, IconSchool, IconPlayerPlay, IconBrandYoutube,
  IconCode, IconMessage2, IconClock, IconCalendar, IconStar,
  IconAward, IconCheck, IconInfoCircle, IconAlertCircle
} from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useXapiTracking } from "@/hooks/useXapiTracking";

const inlineStyles = `
  @keyframes float-image {
    0% { transform: translateY(0px) scale(1); }
    50% { transform: translateY(-3px) scale(1.01); }
    100% { transform: translateY(0px) scale(1); }
  }
  .image-float {
    animation: float-image 4s ease-in-out infinite;
  }
`;

function CardThumbnail({ type }) {
  const configs = {
    material: { img: "/images/material-card.png", gradient: "linear-gradient(135deg, #eae8ff 0%, #dcd9ff 100%)", border: "#d0cbff" },
    video: { img: "/images/video-card.png", gradient: "linear-gradient(135deg, #e3f2fd 0%, #c3e2ff 100%)", border: "#aed4f8", showPlay: true },
    task: { img: "/images/task-card.png", gradient: "linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%)", border: "#fcaeb6" },
    quiz: { img: "/images/quiz-card.png", gradient: "linear-gradient(135deg, #fff8e1 0%, #ffe082 100%)", border: "#f3d17a" },
    feedback: { img: "/images/feedback-card.png", gradient: "linear-gradient(135deg, #fff0f6 0%, #ffdeeb 100%)", border: "#fcc2d7" },
  };
  const cfg = configs[type] || configs.material;
  return (
    <Box style={{ width: "100%", height: 140, background: cfg.gradient, border: `1.5px solid ${cfg.border}`, borderRadius: 16, overflow: "hidden", position: "relative", marginBottom: 12 }}>
      <img src={cfg.img} alt={type} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} onError={(e) => { e.target.style.display = "none"; }} />
      {cfg.showPlay && (
        <Box style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.15)" }}>
          <Box style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,0.95)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(34, 139, 230, 0.25)" }}>
            <IconPlayerPlay size={20} color="#228be6" fill="#228be6" />
          </Box>
        </Box>
      )}
    </Box>
  );
}

function DeadlineBadge({ deadline, isCompleted }) {
  if (!deadline) return null;
  if (isCompleted) return <Badge color="teal" size="sm" radius="xl" variant="light" mt={6} style={{ fontWeight: 800 }}>Selesai</Badge>;
  const now = new Date();
  const d = new Date(deadline);
  const diffHours = Math.round((d - now) / (1000 * 60 * 60));
  const diffDays = Math.ceil(diffHours / 24);
  let label, color;
  if (diffHours < 0) { label = "Terlambat"; color = "red"; }
  else if (diffDays <= 2) { label = diffHours < 24 ? `Due in ${diffHours} hours` : `Due in ${diffDays} days`; color = "red"; }
  else if (diffDays <= 7) { label = `Due in ${diffDays} days`; color = "orange"; }
  else { label = `Due in ${diffDays} days`; color = "green"; }
  return <Badge color={color} size="sm" radius="xl" variant="light" mt={6} style={{ fontWeight: 800 }}>{label}</Badge>;
}

function StatusBadge({ pct, customColor = "teal", isLate = false }) {
  if (pct >= 100) return <Badge color={customColor} size="xs" radius="xl" variant="light" style={{ fontWeight: 600 }}>Completed</Badge>;
  if (isLate && pct < 100) return <Badge color="red" size="xs" radius="xl" variant="light" style={{ fontWeight: 600 }}>Not Completed</Badge>;
  if (pct > 0) return <Badge color="blue" size="xs" radius="xl" variant="light" style={{ fontWeight: 600 }}>In Progress</Badge>;
  return null;
}

export default function WeekPage() {
  const { week } = useParams();
  const router = useRouter();
  const weekId = Array.isArray(week) ? week[0] : week;
  const { trackInteraction, trackPageView, isReady } = useXapiTracking();

  const [intro, setIntro] = useState({ title: "", description: "", slug: "", videoUrl: "", videoId: "" });
  const [progress, setProgress] = useState(0);
  const [videoPct, setVideoPct] = useState(0);
  const [videoCompleted, setVideoCompleted] = useState(false);
  const [quiz, setQuiz] = useState({ status: "available", score: null });
  const [quizMeta, setQuizMeta] = useState({ id: "", questions: 0, timeLimit: 0 });
  const [quizSchedule, setQuizSchedule] = useState({ startTime: null, deadline: null });
  const [feedbackPct, setFeedbackPct] = useState(0);
  const [feedbackCompleted, setFeedbackCompleted] = useState(false);
  const [codingTaskPct, setCodingTaskPct] = useState(0);
  const [codingTaskCompleted, setCodingTaskCompleted] = useState(false);
  const [codingTaskStatus, setCodingTaskStatus] = useState("available");
  const [codingTaskDeadline, setCodingTaskDeadline] = useState(null);
  const [codingTaskStartTime, setCodingTaskStartTime] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showScore, setShowScore] = useState(false);
  const [quizHistory, setQuizHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const videoProgressQueueRef = useRef({ timer: null, inFlight: false });
  const [hoveredCard, setHoveredCard] = useState(null);

  // ✨ Star Rain canvas ref
  const canvasRef = useRef(null);

  // ✨ Star Rain animasi - aktif kalau showScore dan score === 100
  useEffect(() => {
    if (!showScore || quiz.score < 100) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);
    handleResize();

    const colors = ["#fbbf24", "#f59e0b", "#fcd34d", "#3b82f6", "#60a5fa", "#ef4444", "#f87171", "#20c997", "#ffffff", "#fb923c"];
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
        if (s.y > canvas.height + 20) { s.y = -20; s.x = Math.random() * canvas.width; }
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
  }, [showScore, quiz.score]);

  useEffect(() => {
    if (showScore && quizMeta.id) {
      fetch(`/api/quizAttempts?quiz_id=${quizMeta.id}&mode=all`)
        .then(res => res.json())
        .then(data => setQuizHistory(data.attempts || []))
        .catch(() => setQuizHistory([]));
    } else {
      setQuizHistory([]);
    }
  }, [showScore, quizMeta.id]);

  const [reviewingQuiz, setReviewingQuiz] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [loadingReview, setLoadingReview] = useState(false);

  const openReview = async (quizToReview) => {
    setLoadingReview(true);
    setReviewingQuiz(quizToReview);
    try {
      const res = await fetch(`/api/quizzes/${quizToReview.id || quizMeta.id}`);
      if (!res.ok) throw new Error("Gagal mengambil data pembahasan");
      const data = await res.json();
      setReviewData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingReview(false);
    }
  };

  const enqueueVideoCompletion = useCallback((videoId) => {
    if (!videoId) return;
    const q = videoProgressQueueRef.current;
    if (q.timer) clearTimeout(q.timer);
    q.timer = setTimeout(async () => {
      if (q.inFlight) return;
      q.inFlight = true;
      try {
        await fetch("/api/videoProgress", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ video_id: String(videoId), action: "complete" }) });
      } catch { } finally { q.inFlight = false; q.timer = null; }
    }, 300);
  }, []);

  const fmt = (iso) => {
    if (!iso) return "-";
    return new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const now = new Date();
  const startTime = quizSchedule.startTime ? new Date(quizSchedule.startTime) : null;
  const deadlineDate = quizSchedule.deadline ? new Date(quizSchedule.deadline) : null;
  const isBeforeStart = Boolean(startTime && now < startTime);
  const isAfterEnd = Boolean(deadlineDate && now > deadlineDate);
  // Safety: re-compute deadline check directly for the retake button (in case isAfterEnd was stale)
  const quizDeadlinePassed = quizSchedule.deadline ? new Date() > new Date(quizSchedule.deadline) : false;

  const codingTaskDeadlineDate = codingTaskDeadline ? new Date(codingTaskDeadline) : null;
  const isCodingTaskLate = Boolean(codingTaskDeadlineDate && now > codingTaskDeadlineDate);
  const codingTaskStartTimeDate = codingTaskStartTime ? new Date(codingTaskStartTime) : null;
  const isCodingTaskBeforeStart = Boolean(codingTaskStartTimeDate && now < codingTaskStartTimeDate);

  let quizBtnText = "Kerjakan Quiz", quizBtnDisabled = false;
  if (isAfterEnd) { quizBtnText = "Kuis Sudah Ditutup"; quizBtnDisabled = true; }
  else if (isBeforeStart) { quizBtnText = `Dibuka ${fmt(startTime)}`; quizBtnDisabled = true; }
  else if (progress < 100) { quizBtnText = "Selesaikan materi dulu"; quizBtnDisabled = true; }

  const currentUrl = typeof window !== "undefined" ? window.location.href : "";

  useEffect(() => {
    if (isReady && intro.title) trackPageView(`Halaman Minggu: ${intro.title}`, currentUrl);
  }, [isReady, intro.title]);

  const track = (id, name) => { if (isReady) trackInteraction(id, name, currentUrl); };

  useEffect(() => () => { const q = videoProgressQueueRef.current; if (q.timer) clearTimeout(q.timer); }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/weeks/${weekId}?_=${Date.now()}`, { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        const weekData = json?.week;
        if (!weekData || cancelled) return;

        setIntro({ title: weekData.title || "", description: weekData.description || "", slug: weekData.material?.slug || "", videoUrl: weekData.video?.url || "", videoId: weekData.video?.id || "" });
        setQuizMeta(p => ({ ...p, id: weekData.quiz_id || weekData.quiz?.id || "" }));
        setQuizSchedule({ startTime: weekData.quizSchedule?.startTime ?? null, deadline: weekData.quizSchedule?.deadline ?? null });

        const agg = json?.aggregates || {};

        setCodingTaskDeadline(agg.codingTask?.deadline ?? null);
        setCodingTaskStartTime(agg.codingTask?.startTime ?? null);



        const mp = agg.materialProgress;
        if (mp) {
          const pct = mp.completed ? 100 : mp.total_slides > 0 ? Math.round(((Math.min(mp.last_slide, mp.total_slides - 1) + 1) / mp.total_slides) * 100) : 0;
          setProgress(pct);
        }

        const vp = agg.videoProgress;
        if (vp?.completed) { setVideoCompleted(true); setVideoPct(100); } else { setVideoCompleted(false); setVideoPct(0); }

        const qa = agg.quizAttempt;
        if (qa) {
          setQuiz({ status: qa.status === "SUBMITTED" ? "completed" : "available", score: qa.score, userAnswers: qa.user_answers || null, attemptCount: qa.attemptCount || 0 });
          setShowScore(false);
        }

        const qm = agg.quizMeta;
        if (qm) setQuizMeta(p => ({ ...p, id: qm.id, questions: qm.questionsCount || 0, timeLimit: qm.timeLimit || 0 }));

        const fb = Array.isArray(agg.feedbacks) ? agg.feedbacks : [];
        setFeedbackPct(fb.length > 0 ? 100 : 0);
        setFeedbackCompleted(fb.length > 0);

        const ct = agg.codingTask;
        if (ct && Array.isArray(ct.questions)) {
          const total = ct.questions.length;
          if (total > 0) {
            const submitted = ct.questions.filter(q => q.submission && ["SUBMITTED", "GRADED"].includes(q.submission.status)).length;
            const pct = Math.round((submitted / total) * 100);
            setCodingTaskPct(pct);
            setCodingTaskCompleted(submitted === total);
            setCodingTaskStatus(submitted === total ? "completed" : submitted > 0 ? "in-progress" : "available");
          } else { setCodingTaskPct(100); setCodingTaskCompleted(true); setCodingTaskStatus("completed"); }
        } else { setCodingTaskPct(100); setCodingTaskCompleted(true); setCodingTaskStatus("completed"); }
      } catch (e) { console.error("Gagal memuat data minggu:", e); }
      finally { if (!cancelled) setIsLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, [weekId]);

  const codingDisabled = isCodingTaskBeforeStart || (isCodingTaskLate && !codingTaskCompleted);
  const codingBtnText = codingTaskCompleted
    ? "Lihat Detail Jawaban"
    : isCodingTaskBeforeStart
      ? `Dibuka ${fmt(codingTaskStartTimeDate)}`
      : (isCodingTaskLate && !codingTaskCompleted)
        ? "Deadline Telah Berakhir"
        : "Kerjakan Coding Task";

  // Warna tombol coding task
  const codingBtnColor = codingTaskCompleted
    ? "teal"
    : (isCodingTaskLate && !codingTaskCompleted)
      ? "gray"
      : codingDisabled
        ? "gray"
        : "red";

  return (
    <Container size="xl" py="xs" pt={0}>
      <style dangerouslySetInnerHTML={{ __html: inlineStyles }} />

      {/* ✨ Star Rain Canvas - hanya aktif kalau score 100 */}
      <canvas
        ref={canvasRef}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          pointerEvents: "none",
          width: "100vw",
          height: "100vh",
          display: showScore && quiz.score === 100 ? "block" : "none",
        }}
      />

      <Box pos="relative" mih="auto">
        <LoadingOverlay visible={isLoading} zIndex={1000} overlayProps={{ radius: "sm", blur: 2 }} />

        <Breadcrumbs mb={12} separator="/" style={{ fontSize: 12, fontWeight: 700 }}>
          <Anchor href="/auth/dashboard/course" size="xs" c="teal" style={{ textDecoration: "none" }}>Semua Materi</Anchor>
          <Text size="xs" fw={700} c="gray.7">{intro.title || weekId}</Text>
        </Breadcrumbs>

        <Title order={6} mb={10} c="gray.6" tt="uppercase" letterSpacing={1} style={{ fontWeight: 800 }}>Learning Content</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" mb="xl">

          {/* Material Card */}
          <Card shadow={hoveredCard === "material" ? "md" : "sm"} radius="24px" withBorder padding="lg" onMouseEnter={() => setHoveredCard("material")} onMouseLeave={() => setHoveredCard(null)} style={{ display: "flex", flexDirection: "column", borderWidth: 2, borderColor: hoveredCard === "material" ? "#b197fc" : "#e9ecef", boxShadow: hoveredCard === "material" ? "0 10px 24px rgba(132, 94, 247, 0.06)" : "0 4px 12px rgba(0,0,0,0.02)", transform: hoveredCard === "material" ? "translateY(-4px)" : "none", transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)" }}>
            <CardThumbnail type="material" />
            <Group justify="space-between" mb={4} align="center">
              <Text fw={900} size="sm" style={{ color: "#2b2f3a" }}>Material Week</Text>
              <StatusBadge pct={progress} />
            </Group>
            <Text size="xs" c="gray.6" mb="md" lineClamp={2} style={{ flex: 1, lineHeight: 1.4 }}>
              {intro.description || `Memahami konsep ${intro.title} serta penerapannya dalam Object Oriented Programming`}
            </Text>
            <Group justify="space-between" align="center" mb={6}>
              <Text size="xs" fw={700} c="gray.7">{progress >= 100 ? "Completed" : progress > 0 ? "In Progress" : "Not Started"}</Text>
              <Text size="xs" fw={800} c={progress >= 100 ? "teal.7" : "violet.7"}>{progress}%</Text>
            </Group>
            <Progress value={progress} size="md" color={progress >= 100 ? "teal" : "violet"} radius="xl" mb="md" style={{ height: 8, background: "#f1f3f5" }} />
            <Box mt="auto">
              <Button component={Link} href={`/auth/dashboard/course/${intro.slug}`} size="xs" radius="xl" color={progress >= 100 ? "teal" : "violet"} variant="outline" leftSection={<IconBook size={14} />} fullWidth disabled={!intro.slug} onClick={() => track(`week-page#material-btn-${intro.slug}`, `Buka Materi: ${intro.title}`)} style={{ fontWeight: 800, transition: "all 0.2s ease", borderWidth: 2 }} onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"} onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}>
                {progress >= 100 ? "Pelajari Ulang" : progress > 0 ? "Lanjutkan Materi Terakhir" : "Mulai Materi"}
              </Button>
            </Box>
          </Card>

          {/* Video Card */}
          <Card shadow={hoveredCard === "video" ? "md" : "sm"} radius="24px" withBorder padding="lg" onMouseEnter={() => setHoveredCard("video")} onMouseLeave={() => setHoveredCard(null)} style={{ display: "flex", flexDirection: "column", borderWidth: 2, borderColor: hoveredCard === "video" ? "#339af0" : "#e9ecef", boxShadow: hoveredCard === "video" ? "0 10px 24px rgba(51, 154, 240, 0.06)" : "0 4px 12px rgba(0,0,0,0.02)", transform: hoveredCard === "video" ? "translateY(-4px)" : "none", transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)" }}>
            <CardThumbnail type="video" />
            <Group justify="space-between" mb={4} align="center">
              <Text fw={900} size="sm" style={{ color: "#2b2f3a" }}>Video Week</Text>
              <StatusBadge pct={videoPct} />
            </Group>
            <Text size="xs" c="gray.6" mb="md" lineClamp={2} style={{ flex: 1, lineHeight: 1.4 }}>
              Penjelasan visual tentang {intro.title} serta penerapannya dalam Object Oriented Programming
            </Text>
            <Group justify="space-between" align="center" mb={6}>
              <Text size="xs" fw={700} c="gray.7">{videoCompleted ? "Completed" : "In Progress"}</Text>
              <Text size="xs" fw={800} c={videoCompleted ? "teal.7" : "blue.7"}>{videoPct}%</Text>
            </Group>
            <Progress value={videoPct} size="md" color={videoCompleted ? "teal" : "blue"} radius="xl" mb="md" style={{ height: 8, background: "#f1f3f5" }} />
            <Box mt="auto">
              <Button size="xs" radius="xl" color={videoCompleted ? "teal" : "blue"} variant="outline" leftSection={<IconBrandYoutube size={14} />} fullWidth disabled={!intro.videoUrl} onClick={() => { track(`week-page#video-btn-${intro.videoId}`, `Tonton Video: ${intro.title}`); if (!intro.videoUrl) return; if (intro.videoId) { enqueueVideoCompletion(intro.videoId); setVideoCompleted(true); setVideoPct(100); } window.open(intro.videoUrl, "_blank", "noopener,noreferrer"); }} style={{ fontWeight: 800, transition: "all 0.2s ease", borderWidth: 2 }} onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"} onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}>
                {intro.videoUrl ? (videoCompleted ? "Tonton Ulang" : "Tonton Video") : "Link belum tersedia"}
              </Button>
            </Box>
          </Card>
        </SimpleGrid>

        <Title order={6} mb={10} c="gray.6" tt="uppercase" letterSpacing={1} style={{ fontWeight: 800 }}>Assessment</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg" mb="xl">

          {/* Coding Task Card */}
          <Card shadow={hoveredCard === "task" ? "md" : "sm"} radius="24px" withBorder padding="lg" onMouseEnter={() => setHoveredCard("task")} onMouseLeave={() => setHoveredCard(null)} style={{ position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", borderWidth: 2, borderColor: hoveredCard === "task" ? "#ff8787" : "#e9ecef", boxShadow: hoveredCard === "task" ? "0 10px 24px rgba(250, 82, 82, 0.06)" : "0 4px 12px rgba(0,0,0,0.02)", transform: hoveredCard === "task" ? "translateY(-4px)" : "none", transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)" }}>
            <CardThumbnail type="task" />
            <Group justify="space-between" mb={4} align="center">
              <Group gap="xs">
                <Text fw={900} size="sm" style={{ color: "#2b2f3a" }}>Coding Task Week</Text>
                {codingTaskPct > 0 && (
                  <Box style={{ background: "linear-gradient(135deg, #e7f5ff 0%, #d0ebff 100%)", border: "1px solid #228be6", borderRadius: 10, padding: "2px 8px", display: "flex", alignItems: "center", gap: 4 }}>
                    <IconAward size={13} color="#228be6" />
                    <Text size="xs" c="blue.7" fw={900}>
                      {Math.round((codingTaskPct / 100) * 10)}/10
                    </Text>
                  </Box>
                )}
              </Group>
              <StatusBadge pct={codingTaskPct} customColor="blue" isLate={isCodingTaskLate} />
            </Group>
            <Text size="xs" c="gray.6" mb="xs" lineClamp={2} style={{ flex: 1, lineHeight: 1.4 }}>Melatih kemampuan untuk menerapkan {intro.title} dalam Object Oriented Programming</Text>
            <Group gap="xs" wrap="wrap" mb={4}>
              {codingTaskDeadline && (<Group gap={4}><IconCalendar size={12} color="gray" /><Text size="xs" c="gray.6" fw={700}>Deadline {fmt(codingTaskDeadline)}</Text></Group>)}
            </Group>
            <DeadlineBadge deadline={codingTaskDeadline} isCompleted={codingTaskCompleted} />
            {/* Badge Terlambat — muncul jika deadline lewat & belum dikerjakan */}
            {isCodingTaskLate && !codingTaskCompleted && (
              <Badge color="red" size="sm" radius="xl" variant="light" mt={4} style={{ fontWeight: 800 }}>
                Terlambat
              </Badge>
            )}
            <Group justify="space-between" align="center" mt={8} mb={6}>
              <Text size="xs" fw={700} c="gray.7">{codingTaskStatus === "completed" ? "Completed" : "In Progress"}</Text>
              <Text size="xs" fw={800} c="blue.7">{codingTaskPct}%</Text>
            </Group>
            <Progress value={codingTaskPct} size="md" color="blue" radius="xl" mb="md" style={{ height: 8, background: "#f1f3f5" }} />
            <Box mt="auto">
              <Button component={codingDisabled ? "button" : Link} href={codingDisabled ? undefined : `/auth/dashboard/course/week/${weekId}/task`} size="xs" radius="xl" color={codingTaskCompleted ? "teal" : codingDisabled ? "gray" : "red"} variant="outline" leftSection={<IconCode size={14} />} fullWidth disabled={codingDisabled} onClick={() => { if (!codingDisabled) track(`week-page#coding-btn-${weekId}`, `Buka Coding Task: ${intro.title}`); }} style={{ fontWeight: 800, transition: "all 0.2s ease", borderWidth: 2 }} onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"} onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}>
                {codingBtnText}
              </Button>
            </Box>
          </Card>

          {/* Quiz Card */}
          <Card shadow={hoveredCard === "quiz" ? "md" : "sm"} radius="24px" withBorder padding="lg" onMouseEnter={() => setHoveredCard("quiz")} onMouseLeave={() => setHoveredCard(null)} style={{ position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", borderWidth: 2, borderColor: hoveredCard === "quiz" ? "#ffd43b" : "#e9ecef", boxShadow: hoveredCard === "quiz" ? "0 10px 24px rgba(250, 176, 5, 0.06)" : "0 4px 12px rgba(0,0,0,0.02)", transform: hoveredCard === "quiz" ? "translateY(-4px)" : "none", transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)" }}>
            <CardThumbnail type="quiz" />
            <Group justify="space-between" mb={4} align="center">
              <Group gap="xs">
                <Text fw={900} size="sm" style={{ color: "#2b2f3a" }}>Quiz Week</Text>
                {quiz.status === "completed" && quiz.score !== null && (
                  <Box style={{ background: "linear-gradient(135deg, #e6fcf5 0%, #c3fae8 100%)", border: "1px solid #20c997", borderRadius: 10, padding: "2px 8px", display: "flex", alignItems: "center", gap: 4 }}>
                    <IconStar size={13} color="#20c997" fill="#20c997" />
                    <Text size="xs" c="teal.7" fw={900}>{quiz.score}/100</Text>
                  </Box>
                )}
              </Group>
              <StatusBadge pct={quiz.status === "completed" ? 100 : 0} isLate={isAfterEnd} />
            </Group>
            <Text size="xs" c="gray.6" mb="xs" lineClamp={2} style={{ flex: 1, lineHeight: 1.4 }}>Mengukur pemahaman konsep dasar {intro.title} dan Object Oriented Programming</Text>
            <Group gap="xs" wrap="wrap" mb={4}>
              <Group gap={4}><IconClock size={12} color="gray" /><Text size="xs" c="gray.6" fw={700}>{quizMeta.timeLimit > 0 ? `${Math.ceil(quizMeta.timeLimit / 60)} min` : "10 min"}</Text></Group>
              {quizSchedule.deadline && (<Group gap={4}><IconCalendar size={12} color="gray" /><Text size="xs" c="gray.6" fw={700}>Deadline {fmt(quizSchedule.deadline)}</Text></Group>)}
            </Group>
            <DeadlineBadge deadline={quizSchedule.deadline} isCompleted={quiz.status === "completed"} />
            <Group justify="space-between" align="center" mt={8} mb={6}>
              <Text size="xs" fw={700} c="gray.7">{quiz.status === "completed" ? "Completed" : "In Progress"}</Text>
              <Text size="xs" fw={800} c={quiz.status === "completed" ? "teal.7" : "gray.7"}>{quiz.status === "completed" ? 100 : 0}%</Text>
            </Group>
            <Progress value={quiz.status === "completed" ? 100 : 0} size="md" color={quiz.status === "completed" ? "teal" : "gray"} radius="xl" mb="md" style={{ height: 8, background: "#f1f3f5" }} />
            <Box mt="auto">
              {quiz.status === "completed" ? (
                <Button size="xs" radius="xl" color="teal" variant="outline" leftSection={<IconSchool size={14} />} fullWidth onClick={(e) => { e.stopPropagation(); track(`week-page#view-score-${quizMeta.id}`, `Lihat Nilai: ${intro.title}`); setShowScore(true); }} style={{ fontWeight: 800, transition: "all 0.2s ease", borderWidth: 2 }} onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.02)"} onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}>
                  Lihat Nilai
                </Button>
              ) : (
                <Button size="xs" radius="xl" color={quizBtnDisabled ? "gray" : "yellow"} variant="outline" leftSection={<IconPlayerPlay size={14} />} fullWidth disabled={quizBtnDisabled} onClick={() => { if (!quizBtnDisabled) { track(`week-page#quiz-btn-${quizMeta.id}`, `Mulai Quiz: ${intro.title}`); router.push(`/auth/dashboard/quiz/${quizMeta.id}`); } }} style={{ fontWeight: 800, transition: "all 0.2s ease", borderWidth: 2 }} onMouseEnter={(e) => { if (!quizBtnDisabled) e.currentTarget.style.transform = "scale(1.02)"; }} onMouseLeave={(e) => { if (!quizBtnDisabled) e.currentTarget.style.transform = "scale(1)"; }}>
                  {quizBtnText}
                </Button>
              )}
            </Box>
          </Card>
        </SimpleGrid>

        {/* ── Score Overlay - DI LUAR CARD ─────────────── */}
        {showScore && quiz.status === "completed" && (
          <Box style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(15, 23, 42, 0.8)", backdropFilter: "blur(8px)" }} onClick={() => setShowScore(false)}>
            <Card shadow="xl" padding={40} radius={32} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 400, background: "white", textAlign: "center", overflow: "visible", position: "relative" }}>
              {(() => {
                const score = typeof quiz.score === "number" ? quiz.score : 0;
                let starCount = 0;
                if (score >= 90) starCount = 3;
                else if (score >= 80) starCount = 2;
                else if (score >= 70) starCount = 1;
                const cx = 120, cy = 140, r = 90;
                const angles = [210, 270, 330];
                const starSizes = [40, 48, 40];
                const starPositions = angles.map((deg, i) => {
                  const rad = (deg * Math.PI) / 180;
                  const halfSize = starSizes[i] / 2;
                  return { left: Math.round(cx + r * Math.cos(rad) - halfSize), top: Math.round(cy + r * Math.sin(rad) - halfSize) };
                });
                return (
                  <Box style={{ position: "absolute", top: -140, left: "50%", transform: "translateX(-50%)", width: 240, height: 190, pointerEvents: "none" }}>
                    <style dangerouslySetInnerHTML={{
                      __html: `
                      @keyframes popStar { 0% { transform: scale(0) rotate(-60deg); opacity: 0; } 60% { transform: scale(1.4) rotate(15deg); opacity: 1; } 80% { transform: scale(0.88) rotate(-5deg); } 100% { transform: scale(1) rotate(0deg); opacity: 1; } }
                      @keyframes twinkle { 0%, 100% { filter: drop-shadow(0 4px 14px rgba(251,191,36,0.8)) brightness(1); } 45% { filter: drop-shadow(0 4px 24px rgba(251,191,36,1.0)) brightness(1.4); } 60% { filter: drop-shadow(0 2px 6px rgba(251,191,36,0.35)) brightness(0.85); } }
                      .star-inactive-week { position: absolute; opacity: 0.2; }
                    ` }} />
                    {starPositions.map((pos, idx) => {
                      const isActive = (idx + 1) <= starCount;
                      const popDelay = 0.1 + idx * 0.2;
                      const twinkleDelay = popDelay + 0.7;
                      return (
                        <Box key={idx} className={isActive ? undefined : "star-inactive-week"} style={{ position: "absolute", left: pos.left, top: pos.top, animation: isActive ? `popStar 0.6s cubic-bezier(0.34,1.56,0.64,1) ${popDelay}s forwards, twinkle 1.8s ease-in-out ${twinkleDelay}s infinite` : undefined, opacity: isActive ? 0 : undefined }}>
                          <IconStar size={starSizes[idx]} fill={isActive ? "#fbbf24" : "none"} color={isActive ? "#d97706" : "#cbd5e1"} />
                        </Box>
                      );
                    })}
                    <Box style={{ position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)", backgroundColor: "#fbbf24", width: 100, height: 100, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 25px -5px rgba(251, 191, 36, 0.5)", border: "8px solid white" }}>
                      <IconSchool size={48} color="white" />
                    </Box>
                  </Box>
                );
              })()}
              <Stack gap="xs" mt={80}>
                <Text fw={900} size="xl" style={{ color: "#1e293b" }}>Selamat! 🎉</Text>
                <Text size="sm" c="dimmed" fw={500}>Anda telah menyelesaikan kuis</Text>
                <Text size="md" fw={700} c="blue.7" mb="xs">"{intro.title}"</Text>
                <Box py={20} style={{ borderRadius: 24, background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)", border: "2px dashed #4ade80" }}>
                  <Text size="sm" fw={800} c="teal.8" tt="uppercase" letterSpacing={1}>Skor Akhir Anda</Text>
                  <Text style={{ fontSize: 80, fontWeight: 900, color: "#059669", lineHeight: 1.1 }}>{typeof quiz.score === "number" ? quiz.score : 0}</Text>
                  <Text size="10px" c="teal.8" fw={600} mt={4} style={{ display: 'none' }}>Percobaan {quiz.attemptCount} / 3</Text>
                </Box>
                {quizHistory.length > 0 && (
                  <Box w="100%" mt="md" style={{ display: 'none' }}>
                    <Group justify="space-between" align="center" mb={4}>
                      <Text size="xs" fw={700} c="dimmed">Riwayat Percobaan</Text>
                      <Badge variant="light" color="teal" size="xs">{quizHistory.length} Percobaan</Badge>
                    </Group>
                    <Divider mb="xs" />
                    <Stack gap={4} style={{ maxHeight: 150, overflowY: "auto", padding: "0 4px" }}>
                      {quizHistory.map((att, i) => {
                        const dateStr = att.finished_at ? new Date(att.finished_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";
                        const dur = att.started_at && att.finished_at ? Math.floor((new Date(att.finished_at) - new Date(att.started_at)) / 1000) : 0;
                        const m = Math.floor(dur / 60);
                        const s = dur % 60;
                        return (
                          <Group key={att.id} justify="space-between" p="xs" style={{ borderBottom: "1px solid var(--mantine-color-gray-1)" }}>
                            <Box style={{ textAlign: "left" }}>
                              <Text size="10px" fw={700}>Percobaan {quizHistory.length - i}</Text>
                              <Text size="9px" c="dimmed">{dateStr} • {m}m {s}s</Text>
                            </Box>
                            <Badge variant="light" color={att.score >= 70 ? "teal" : "orange"} size="xs">Skor: {att.score}</Badge>
                          </Group>
                        );
                      })}
                    </Stack>
                  </Box>
                )}
                <Stack w="100%" gap="xs" mt="sm">
                  <Group grow gap="md">
                    <Button radius="xl" size="md" variant="light" color="blue" style={{ display: 'none' }} onClick={() => { openReview({ ...quizMeta, userAnswers: quiz.userAnswers }); setShowScore(false); }}>Pembahasan</Button>
                    {(quiz.score < 70 && quiz.attemptCount < 3 && !isAfterEnd && !quizDeadlinePassed) && (
                      <Button radius="xl" size="md" color="orange" component={Link} href={`/auth/dashboard/quiz/${quizMeta.id}`} leftSection={<IconAlertCircle size={18} />}>Ulangi Kuis</Button>
                    )}
                    {(quiz.score < 70 && quiz.attemptCount < 3 && (isAfterEnd || quizDeadlinePassed)) && (
                      <Button radius="xl" size="md" color="gray" variant="light" disabled leftSection={<IconAlertCircle size={18} />}>Kuis Sudah Ditutup</Button>
                    )}
                  </Group>
                  <Button fullWidth radius="xl" size="md" variant="gradient" gradient={{ from: "teal", to: "green" }} onClick={() => setShowScore(false)}>Selesai</Button>
                </Stack>
              </Stack>
            </Card>
          </Box>
        )}

        {/* Reflection */}
        <Card shadow="sm" radius="24px" withBorder padding={0} mb="xs" style={{ overflow: "hidden", display: "flex", flexDirection: "row", height: 90, borderWidth: 2, borderColor: feedbackCompleted ? "#c3fae8" : "#fcc2d7", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}>
          <Box style={{ width: 130, flexShrink: 0, overflow: "hidden", position: "relative" }}>
            <img src="/images/feedback-card.png" alt="feedback" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} onError={(e) => { e.target.style.display = "none"; e.target.parentElement.style.background = "linear-gradient(135deg, #fff0f6 0%, #ffdeeb 100%)"; }} />
          </Box>
          <Box style={{ flex: 1, padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", background: feedbackCompleted ? "linear-gradient(135deg, #f2fbf7 0%, #ffffff 100%)" : "linear-gradient(135deg, #fff5f8 0%, #ffffff 100%)" }}>
            <Box>
              <Text fw={900} size="sm" style={{ color: "#2b2f3a" }}>Weekly Feedback</Text>
              <Text size="xs" c="gray.6">Berikan umpan balik tentang materi minggu ini.</Text>
            </Box>
            <Button component={Link} href={`/auth/dashboard/course/week/${weekId}/feedback`} size="xs" color={feedbackCompleted ? "teal" : "pink"} variant="outline" radius="xl" leftSection={<IconMessage2 size={14} />} onClick={() => track(`week-page#feedback-btn-${weekId}`, `Isi Feedback: ${intro.title}`)} style={{ fontWeight: 800, borderWidth: 2 }} onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.03)"} onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}>
              {feedbackCompleted ? "Completed" : "Submit Feedback"}
            </Button>
          </Box>
        </Card>

        {/* Modal Pembahasan */}
        <Modal opened={!!reviewingQuiz} onClose={() => { setReviewingQuiz(null); setReviewData(null); }} title={
          <Group gap="sm" py={4}>
            <ThemeIcon color="teal" variant="light" radius="xl" size="lg" style={{ border: "1.5px solid #12b886" }}><IconInfoCircle size={18} color="#12b886" /></ThemeIcon>
            <Box>
              <Text fw={900} size="md" style={{ color: "#2b2f3a", letterSpacing: -0.5 }}>Pembahasan Kuis</Text>
              <Text size="xs" c="gray.6" fw={700}>{reviewingQuiz?.title}</Text>
            </Box>
          </Group>
        } size="70%" radius="24px" yOffset={100} styles={{ header: { borderBottom: '2px solid #e9ecef', marginBottom: '20px', padding: '20px 24px' }, body: { padding: '0 24px 24px 24px' } }}>
          <LoadingOverlay visible={loadingReview} overlayProps={{ radius: "md", blur: 1 }} />
          {reviewData && (
            <Stack gap="md">
              <Alert color="teal" variant="light" radius="xl">
                <Text size="xs" fw={700} c="teal.9">Berikut adalah daftar pertanyaan beserta kunci jawaban yang benar. Gunakan ini untuk meninjau kembali materi yang telah Anda kerjakan.</Text>
              </Alert>
              {reviewData.questions.map((q, idx) => (
                <Paper key={q.id} withBorder p="md" radius="16px" style={{ borderColor: "#e9ecef", background: "#fcfdfd" }}>
                  <Group justify="space-between" mb="xs">
                    <Badge variant="filled" color="gray" size="xs" radius="md" style={{ fontWeight: 800 }}>Soal {idx + 1}</Badge>
                  </Group>
                  <Text fw={800} mb="md" style={{ color: "#2b2f3a", fontSize: 14 }}>{q.question_text}</Text>
                  <Stack gap="xs">
                    {q.answers.map((ans) => {
                      const userAns = Array.isArray(reviewingQuiz?.userAnswers) ? reviewingQuiz.userAnswers.find(ua => String(ua.question_id) === String(q.id)) : null;
                      const isUserPick = userAns && String(userAns.answer_id) === String(ans.id);
                      const isCorrect = ans.is_correct;
                      let borderColor = '#e9ecef', bgColor = 'transparent', textColor = '#495057', textWeight = 400;
                      if (isCorrect) { borderColor = '#12b886'; bgColor = '#e6fcf5'; textColor = '#0c8569'; textWeight = 800; }
                      else if (isUserPick && !isCorrect) { borderColor = '#fa5252'; bgColor = '#fff5f5'; textColor = '#c92a2a'; textWeight = 800; }
                      return (
                        <Box key={ans.id} p="xs" style={{ borderRadius: '12px', border: `2px solid ${borderColor}`, backgroundColor: bgColor, display: 'flex', alignItems: 'center', gap: '12px', transition: "all 0.2s ease" }}>
                          {isCorrect ? (<ThemeIcon color="teal" size="sm" radius="xl" variant="filled"><IconCheck size={10} /></ThemeIcon>) : isUserPick ? (<ThemeIcon color="red" size="sm" radius="xl" variant="filled"><IconAlertCircle size={10} /></ThemeIcon>) : (<Box style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid #dee2e6', background: 'white' }} />)}
                          <Text size="sm" c={textColor} fw={textWeight}>{ans.answer_text}</Text>
                        </Box>
                      );
                    })}
                  </Stack>
                </Paper>
              ))}
              <Button fullWidth mt="md" radius="xl" color="teal" onClick={() => setReviewingQuiz(null)} style={{ background: "linear-gradient(135deg, #12b886, #0ca678)", fontWeight: 800 }}>Tutup Pembahasan</Button>
            </Stack>
          )}
        </Modal>
      </Box>
    </Container>
  );
}