"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Modal, Text, Button, Group } from "@mantine/core";
import { useXapi } from "@/hooks/useXapi";
import { logoutStatement } from "@/lib/xapi-helpers";
import { clearXapiSessionId } from "@/lib/xapi-session";

export default function IdleLogout({ idleMinutes = 30, warningSeconds = 60 }) {
  const router = useRouter();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(warningSeconds);
  const { actor, sessionId, sendStatements } = useXapi();
  const logoutTimerRef = useRef(null);
  const warnTimerRef = useRef(null);
  const warnIntervalRef = useRef(null);
  const loggingOutRef = useRef(false);

  const clearAllTimers = () => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    if (warnIntervalRef.current) clearInterval(warnIntervalRef.current);
    logoutTimerRef.current = null;
    warnTimerRef.current = null;
    warnIntervalRef.current = null;
  };

  const signOutNow = async () => {
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;
    clearAllTimers();
    try {
      if (actor && sessionId) {
        await sendStatements(logoutStatement(actor, sessionId));
      }
    } catch (err) {
      console.warn("xAPI logout statement failed", err);
    } finally {
      clearXapiSessionId();
    }
    try {
      await supabase.auth.signOut();
    } catch {}
    router.push("/auth/login?reason=idle");
  };

  const scheduleTimers = () => {
    clearAllTimers();
    setShowWarning(false);
    setSecondsLeft(warningSeconds);

    const idleMs = Math.max(5_000, (idleMinutes || 30) * 60 * 1000);
    const warnMs = Math.min(idleMs - 1_000, Math.max(5_000, (warningSeconds || 60) * 1000));
    const warnStartMs = Math.max(0, idleMs - warnMs);

    warnTimerRef.current = setTimeout(() => {
      setShowWarning(true);
      let remain = Math.round(warnMs / 1000);
      setSecondsLeft(remain);
      warnIntervalRef.current = setInterval(() => {
        remain -= 1;
        setSecondsLeft(remain);
        if (remain <= 0) {
          clearInterval(warnIntervalRef.current);
          signOutNow();
        }
      }, 1000);
    }, warnStartMs);

    logoutTimerRef.current = setTimeout(() => {
      signOutNow();
    }, idleMs);
  };

  const activity = () => {
    if (loggingOutRef.current) return;
    scheduleTimers();
    try {
      localStorage.setItem("idle:lastActivity", String(Date.now()));
    } catch {}
  };

  useEffect(() => {
    scheduleTimers();

    const onStorage = (e) => {
      if (e.key === "idle:lastActivity") scheduleTimers();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") activity();
    };

    window.addEventListener("mousemove", activity);
    window.addEventListener("mousedown", activity);
    window.addEventListener("keydown", activity);
    window.addEventListener("scroll", activity, { passive: true });
    window.addEventListener("touchstart", activity, { passive: true });
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);

    return () => {
      clearAllTimers();
      window.removeEventListener("mousemove", activity);
      window.removeEventListener("mousedown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("scroll", activity);
      window.removeEventListener("touchstart", activity);
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idleMinutes, warningSeconds]);

  return (
    <Modal opened={showWarning} onClose={activity} withCloseButton={false} centered title="Anda akan logout" size="sm">
      <Text c="dimmed" mb="md">
        Tidak ada aktivitas terdeteksi. Anda akan logout otomatis dalam {secondsLeft} detik.
      </Text>
      <Group justify="flex-end">
        <Button variant="default" onClick={activity}>
          Tetap masuk
        </Button>
        <Button color="red" onClick={signOutNow}>
          Logout sekarang
        </Button>
      </Group>
    </Modal>
  );
}
