// src/components/auth/LoginForm.jsx
"use client";
import { useForm } from "@mantine/form";
import { TextInput, PasswordInput, Button, Box, Alert } from "@mantine/core";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { buildActorFromUser, fetchTransport, loginStatement, sendWithQueue, baseStatement, activity, XAPI_VERBS, localIsoWithOffset } from "@/lib/xapi-helpers";
import { ensureXapiSessionId } from "@/lib/xapi-session";
import { LOCAL_TIMESTAMP_EXTENSION, SESSION_ID_EXTENSION } from "@/lib/xapi-constants";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  /* ========= xAPI runtime ========= */
  const transportRef = useRef(fetchTransport("/api/xapi"));
  const sessionIdRef = useRef(null);
  const actorRef = useRef(null);

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
    const sid = ensureXapiSessionId();
    sessionIdRef.current = sid || "anon-session";
    actorRef.current = {
      account: { homePage: origin, name: sessionIdRef.current },
      name: "Anonymous",
    };

    // experienced: form terlihat
    const stmt = baseStatement({
      actor: actorRef.current,
      verbId: XAPI_VERBS.experienced,
      object: activity(`${origin}/auth/login#form`, "Tampilan Form Login", "http://adlnet.gov/expapi/activities/form"),
      context: { extensions: { [SESSION_ID_EXTENSION]: sessionIdRef.current, [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset() } },
    });
    void sendWithQueue([stmt], transportRef.current);
  }, []);
  /* ================================= */

  const form = useForm({
    initialValues: {
      email: "",
      password: "",
    },
    validate: {
      email: (value) => (/^\S+@\S+$/.test(value) ? null : "Email tidak valid"),
    },
  });

  const handleSubmit = async (values) => {
    setLoading(true);
    setError(null);

    // interacted: klik tombol Login
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
      const clickStmt = baseStatement({
        actor: actorRef.current,
        verbId: XAPI_VERBS.interacted,
        object: activity(`${origin}/auth/login#submit`, "Klik Login", "http://adlnet.gov/expapi/activities/interaction"),
        context: { extensions: { [SESSION_ID_EXTENSION]: sessionIdRef.current, [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset() } },
      });
      await sendWithQueue([clickStmt], transportRef.current);
    } catch {}

    // initialized: mulai attempt login
    let attemptId = undefined;
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
      attemptId = (typeof crypto !== "undefined" && crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const initStmt = baseStatement({
        actor: actorRef.current,
        verbId: XAPI_VERBS.initialized,
        object: activity(`${origin}/auth/login#attempt`, "Attempt Login", "http://adlnet.gov/expapi/activities/assessment"),
        context: {
          extensions: {
            [SESSION_ID_EXTENSION]: sessionIdRef.current,
            [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
            "https://app.example.com/xapi/ext/attempt_id": attemptId,
          },
        },
      });
      await sendWithQueue([initStmt], transportRef.current);
    } catch {}

    try {
      // 1) Authenticate via Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });
      if (authError) throw authError;
      if (!authData?.user) throw new Error("Login gagal");

      // Kirim xAPI loggedIn (sudah ada sebelumnya)
      try {
        const homePage = typeof window !== "undefined" ? window.location.origin : undefined;
        const sessionId = ensureXapiSessionId(authData.user.id);
        const actor = buildActorFromUser(
          {
            id: authData.user.id,
            email: authData.user.email ?? authData.user.user_metadata?.email ?? undefined,
            name: authData.user.user_metadata?.name ?? authData.user.user_metadata?.full_name ?? authData.user.user_metadata?.fullName ?? undefined,
          },
          homePage
        );
        if (sessionId) {
          await sendWithQueue([loginStatement(actor, sessionId)], fetchTransport("/api/xapi"));
        }
      } catch (sendErr) {
        console.warn("xAPI login statement failed", sendErr);
      }

      // completed: attempt login sukses
      try {
        const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
        const doneStmt = baseStatement({
          actor: actorRef.current,
          verbId: XAPI_VERBS.completed,
          object: activity(`${origin}/auth/login#attempt`, "Login Berhasil", "http://adlnet.gov/expapi/activities/assessment"),
          context: {
            extensions: {
              [SESSION_ID_EXTENSION]: sessionIdRef.current,
              [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
              ...(attemptId ? { "https://app.example.com/xapi/ext/attempt_id": attemptId } : {}),
            },
          },
          // result.success tidak wajib di 'completed', tapi aman jika ingin menandai
          result: { success: true },
        });
        await sendWithQueue([doneStmt], transportRef.current);
      } catch {}

      // 2) Fetch merged profile from API (server uses Prisma)
      const meRes = await fetch("/api/me", { credentials: "include" });
      const me = await meRes.json();
      const role = me?.user?.role || "mahasiswa";
      // 3) Redirect by role
      router.push(role === "dosen" ? "/auth/dosen-dashboard" : "/auth/dashboard");
    } catch (err) {
      setError("Email atau password salah");

      // failed: attempt login gagal
      try {
        const origin = typeof window !== "undefined" ? window.location.origin : "https://app.example.com";
        const failStmt = baseStatement({
          actor: actorRef.current,
          verbId: XAPI_VERBS.failed,
          object: activity(`${origin}/auth/login#attempt`, "Login Gagal", "http://adlnet.gov/expapi/activities/assessment"),
          context: {
            extensions: {
              [SESSION_ID_EXTENSION]: sessionIdRef.current,
              [LOCAL_TIMESTAMP_EXTENSION]: localIsoWithOffset(),
              ...(attemptId ? { "https://app.example.com/xapi/ext/attempt_id": attemptId } : {}),
              "https://app.example.com/xapi/ext/message": String(err?.message || "error"),
            },
          },
          result: { success: false },
        });
        await sendWithQueue([failStmt], transportRef.current);
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box maw={340} mx="auto">
      {error && (
        <Alert color="red" mb="md">
          {error}
        </Alert>
      )}

      <form
        onSubmit={form.onSubmit((values) => {
          // klik submit sudah dilog di handleSubmit (interacted)
          handleSubmit(values);
        })}
      >
        <TextInput label="Email" placeholder="your@email.com" {...form.getInputProps("email")} mb="md" required />

        <PasswordInput label="Password" placeholder="Your password" mt="md" {...form.getInputProps("password")} mb="xl" required />

        <Button type="submit" fullWidth loading={loading} color="teal.6">
          Login
        </Button>
      </form>
    </Box>
  );
}
