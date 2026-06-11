"use client";
import { Card, Title, Text, Group, Badge, Progress, Button, SimpleGrid, Box, Paper } from "@mantine/core";
import { IconCheck, IconEye, IconPlayerPlay } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { ENABLE_SCORING } from "@/lib/featureFlags";

/* ====================== XAPI IMPORTS & SETUP (samakan dengan Navbar) ====================== */
import { buildActorFromUser, baseStatement, activity, fetchTransport, sendWithQueue, XAPI_VERBS, localIsoWithOffset } from "@/lib/xapi-helpers"; // ⬅️ sesuaikan path
import { ensureXapiSessionId } from "@/lib/xapi-session"; // ⬅️ sesuaikan path
import { LOCAL_TIMESTAMP_EXTENSION, SESSION_ID_EXTENSION } from "@/lib/xapi-constants"; // ⬅️ sesuaikan path
/* ========================================================================================= */

export default function QuizGrid({ quizzes = [], onStartQuiz, overlayReview = false }) {
  const [mounted, setMounted] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const [showOverlay, setShowOverlay] = useState({});

  /* ====================== XAPI RUNTIME (actor, session, transport) ====================== */
  const transportRef = useRef(fetchTransport("/api/xapi"));
  const sessionIdRef = useRef(undefined);
  const actorRef = useRef(null);

  // TODO: ganti dengan user dari auth/session kamu
  const currentUser = { id: "user-id", email: "user@example.com", name: "Mahasiswa" };

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
    const safeUser = currentUser?.id ? currentUser : { id: "anon", name: "Anonymous" };
    actorRef.current = buildActorFromUser(safeUser, origin);
    if (typeof window !== "undefined") {
      sessionIdRef.current = ensureXapiSessionId(safeUser.id);
    }
  }, []);

  const sendStmt = async (verbId, objId, name, type, result, ctxExt = {}) => {
    try {
      const actor = actorRef.current;
      if (!actor) return;
      const stmt = baseStatement({
        actor,
        verbId,
        object: activity(objId, name, type),
        ...(result ? { result } : {}),
        context: {
          extensions: {
            ...(sessionIdRef.current ? { [SESSION_ID_EXTENSION]: sessionIdRef.current } : {}),
            [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
            ...ctxExt,
          },
        },
      });
      await sendWithQueue([stmt], transportRef.current);
    } catch (e) {
      console.error("[xAPI][QuizGrid] send error:", e);
    }
  };
  /* ===================================================================================== */

  // Lifecycle xAPI
  useEffect(() => {
    setMounted(true);
    (async () => {
      if (typeof window !== "undefined") {
        await sendStmt(XAPI_VERBS.initialized, `${window.location.origin}/ui/quiz/grid`, "Buka Quiz Grid", "http://adlnet.gov/expapi/activities/section");
      }
    })();
    return () => {
      if (typeof window !== "undefined") {
        sendStmt(XAPI_VERBS.terminated, `${window.location.origin}/ui/quiz/grid`, "Tutup Quiz Grid", "http://adlnet.gov/expapi/activities/section");
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load progres/attempt
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const entries = await Promise.all(
          (quizzes || []).map(async (q) => {
            const id = String(q.id);
            let status = q.status || "available";
            let score = q.score ?? null;
            let correct = q.correct ?? null;
            let total = q.totalQuestions ?? null;

            // Status & score dari DB attempt
            try {
              const r = await fetch(`/api/quizAttempts?quiz_id=${encodeURIComponent(id)}`, { cache: "no-store" });
              if (r.ok) {
                const { attempt } = await r.json();
                if (attempt) {
                  status = attempt.status === "SUBMITTED" ? "completed" : "available";
                  score = attempt.score ?? score;
                  correct = attempt.correct ?? correct;
                  total = attempt.total ?? total;
                }
              }
            } catch {}

            // Prasyarat material
            let unlocked = true;
            let slidesPct = undefined;
            let completedMat = undefined;
            const matSlug = q.requiredMaterialSlug;
            if (matSlug) {
              try {
                const r2 = await fetch(`/api/progress?material_slug=${encodeURIComponent(matSlug)}`, { cache: "no-store" });
                if (r2.ok) {
                  const { progress } = await r2.json();
                  if (progress) {
                    completedMat = progress.completed === true;
                    const t = Number(progress.total_slides) || 0;
                    const i = Number(progress.last_slide) || 0;
                    const safeT = t > 0 ? t : 0;
                    const safeI = i >= 0 ? i : 0;
                    slidesPct = safeT > 0 ? Math.round(((Math.min(safeI, safeT - 1) + 1) / safeT) * 100) : 0;
                  }
                }
              } catch {}
              if (slidesPct == null && typeof window !== "undefined") {
                // fallback localStorage
                const totalMatStr = localStorage.getItem(`course:${matSlug}:lastSlide:total`) || localStorage.getItem(`course:${matSlug}:total`) || "0";
                const idxMatStr = localStorage.getItem(`course:${matSlug}:lastSlide`) || "0";
                const t = parseInt(totalMatStr, 10);
                const i = parseInt(idxMatStr, 10);
                const safeT = Number.isFinite(t) && t > 0 ? t : 0;
                const safeI = Number.isFinite(i) && i >= 0 ? i : 0;
                slidesPct = safeT > 0 ? Math.round(((Math.min(safeI, safeT - 1) + 1) / safeT) * 100) : 0;
              }
              unlocked = completedMat === true ? true : (slidesPct || 0) >= 100;
            }

            // Fallback localStorage untuk status/score
            if (typeof window !== "undefined") {
              if (status !== "completed") {
                const st = localStorage.getItem(`quiz:${id}:status`);
                if (st === "completed") status = "completed";
              }
              if (score == null) {
                const scStr = localStorage.getItem(`quiz:${id}:score`);
                if (scStr != null) score = Number(scStr);
              }
              if (correct == null) {
                const str = localStorage.getItem(`quiz:${id}:correct`);
                if (str != null) correct = Number(str);
              }
              if (total == null) {
                const str = localStorage.getItem(`quiz:${id}:total`);
                if (str != null) total = Number(str);
              }
            }

            return [id, { status, score, correct, total, unlocked, slidesPct }];
          })
        );
        if (!cancelled) setProgressMap(Object.fromEntries(entries));
      } catch (e) {
        console.error("[QuizGrid] load error:", e);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [quizzes]);

  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
      {quizzes.map((quiz) => {
        const id = String(quiz.id);
        const computed = progressMap[id] || {};
        const status = mounted ? computed.status || quiz.status : quiz.status;
        const score = mounted ? computed.score ?? quiz.score : quiz.score;
        const correct = mounted ? computed.correct ?? quiz.correct : quiz.correct;
        const totalQ = mounted ? computed.total ?? quiz.totalQuestions : quiz.totalQuestions;
        const unlocked = mounted ? computed.unlocked ?? true : true;

        // ====== Handlers tombol + xAPI ======

        // Mulai Quiz: jika locked → interacted; jika unlocked → launched
        const handleStart = async () => {
          if (typeof window === "undefined") return;
          const quizUrl = `${window.location.origin}/quiz/${id}`;

          if (!unlocked || status === "upcoming") {
            await sendStmt(XAPI_VERBS.interacted, quizUrl, `Klik Mulai (Locked/Upcoming): ${quiz.title}`, "http://adlnet.gov/expapi/activities/assessment", undefined, {
              "https://app.example.com/xapi/ext/prereqUnlocked": !!unlocked,
              "https://app.example.com/xapi/ext/reason": status === "upcoming" ? "upcoming" : "locked",
            });
            // OPTIONAL: tampilkan toast/peringatan UI di sini
            return;
          }

          await sendStmt(XAPI_VERBS.launched, quizUrl, `Mulai Quiz: ${quiz.title}`, "http://adlnet.gov/expapi/activities/assessment", undefined, { "https://app.example.com/xapi/ext/prereqUnlocked": true });
          onStartQuiz?.(quiz.id);
        };

        // Review Results (non-overlay) → experienced
        const handleReview = async () => {
          if (typeof window === "undefined") return;
          await sendStmt(XAPI_VERBS.experienced, `${window.location.origin}/quiz/${id}/review`, `Review Hasil Quiz: ${quiz.title}`, "http://adlnet.gov/expapi/activities/assessment", undefined, {
            "https://app.example.com/xapi/ext/scorePercent": typeof score === "number" ? score : null,
          });
          onStartQuiz?.(quiz.id); // atau arahkan ke halaman review
        };

        // Lihat Nilai (overlay) → experienced (buka)
        const openOverlay = async () => {
          const next = !showOverlay[id];
          setShowOverlay((prev) => ({ ...prev, [id]: next }));
          if (typeof window !== "undefined" && next) {
            await sendStmt(XAPI_VERBS.experienced, `${window.location.origin}/ui/quiz/${id}/overlay`, `Buka Overlay Nilai: ${quiz.title}`, "http://adlnet.gov/expapi/activities/section");
          }
        };

        // Tutup overlay → interacted
        const closeOverlay = async (e) => {
          e?.stopPropagation?.();
          setShowOverlay((prev) => ({ ...prev, [id]: false }));
          if (typeof window !== "undefined") {
            await sendStmt(XAPI_VERBS.interacted, `${window.location.origin}/ui/quiz/${id}/overlay`, `Tutup Overlay Nilai: ${quiz.title}`, "http://adlnet.gov/expapi/activities/section");
          }
        };

        // Styling “disabled” tanpa mematikan onClick (agar xAPI tetap terkirim)
        const visuallyDisabled = !unlocked || status === "upcoming";
        const startButtonProps = visuallyDisabled ? { "aria-disabled": true, style: { opacity: 0.6, cursor: "not-allowed" } } : {};

        return (
          <Card key={quiz.id} shadow="sm" padding="lg" radius="md" withBorder style={{ position: "relative", overflow: "hidden", display: "flex", flexDirection: "column", height: "100%" }}>
            <Group justify="space-between" mb="xs">
              <Title order={4}>{quiz.title}</Title>
              <Badge color={status === "completed" ? "green" : status === "available" ? "blue" : "gray"}>{status === "completed" ? "Completed" : status === "available" ? "Available" : "Upcoming"}</Badge>
            </Group>

            <Text size="sm" c="dimmed" mb="md">
              {quiz.description}
            </Text>

            <Box mb="md">
              {/* Status bar: menandai selesai/belum (bukan nilai) */}
              <Box mb={10}>
                <Group justify="space-between" mb={5}>
                  <Text size="sm">Status</Text>
                  <Group gap={8}>
                    <Box style={{ width: 8, height: 8, borderRadius: 999, background: status === "completed" ? "var(--mantine-color-teal-6)" : "var(--mantine-color-gray-5)" }} />
                    <Text size="sm" c={status === "completed" ? "teal" : "dimmed"}>
                      {status === "completed" ? "Selesai" : "Belum dikerjakan"}
                    </Text>
                  </Group>
                </Group>
                <Progress value={status === "completed" ? 100 : 0} size="sm" color={status === "completed" ? "teal" : "gray"} />
              </Box>

              {/* Score box (non-overlay mode) */}
              {ENABLE_SCORING && !overlayReview && status === "completed" && typeof score === "number" && (
                <Paper withBorder p="sm" radius="md">
                  <Group justify="space-between">
                    <Text size="sm" c="dimmed">
                      Nilai
                    </Text>
                    <Group gap={6}>
                      <IconCheck size={16} color="green" />
                      <Text fw={600}>{score}%</Text>
                    </Group>
                  </Group>
                </Paper>
              )}
            </Box>

            <Box mt="auto">
              {status === "completed" ? (
                ENABLE_SCORING ? (
                  overlayReview ? (
                    <Button color="teal" fullWidth leftSection={<IconEye size={16} />} onClick={openOverlay}>
                      Lihat Nilai
                    </Button>
                  ) : (
                    <Button variant="outline" color="teal" fullWidth leftSection={<IconCheck size={16} />} onClick={handleReview}>
                      Review Results
                    </Button>
                  )
                ) : (
                  <Button disabled variant="outline" color="teal" fullWidth leftSection={<IconCheck size={16} />}>
                    Quiz Selesai
                  </Button>
                )
              ) : (
                <Button color="teal" fullWidth leftSection={<IconPlayerPlay size={16} />} onClick={handleStart} {...startButtonProps}>
                  {status === "upcoming" ? "Coming Soon" : !unlocked ? "Selesaikan materi dulu" : "Mulai Quiz"}
                </Button>
              )}
            </Box>

            {ENABLE_SCORING && overlayReview && status === "completed" && (
              <Box
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(180deg, var(--mantine-color-teal-6) 0%, var(--mantine-color-teal-7) 100%)",
                  color: "white",
                  borderRadius: 12,
                  padding: 28,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  transform: showOverlay[id] ? "translateY(0%)" : "translateY(calc(-100% - 6px))",
                  transition: "transform 240ms ease",
                  pointerEvents: showOverlay[id] ? "auto" : "none",
                  cursor: "pointer",
                }}
                onClick={closeOverlay} // klik area overlay = tutup + xAPI interacted
              >
                <Title order={4} c="white" mb={2}>
                  {quiz.title}
                </Title>
                <Text fw={600} size="lg" mb={-4}>
                  Nilai :
                </Text>
                <Text style={{ fontSize: 76, lineHeight: 1, fontWeight: 800 }}>{typeof score === "number" ? score : 0}</Text>
                {typeof correct === "number" && typeof totalQ === "number" && (
                  <Text size="sm" mt={4}>
                    Benar {correct} dari {totalQ} soal
                  </Text>
                )}
                <Text size="sm" mt={10} style={{ opacity: 0.9 }}>
                  - Klik di area mana pun untuk kembali -
                </Text>
                <Button mt="md" variant="white" color="teal" onClick={closeOverlay}>
                  Tutup
                </Button>
              </Box>
            )}
          </Card>
        );
      })}
    </SimpleGrid>
  );
}
