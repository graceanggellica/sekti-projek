// =======================================================
// LoginForm.tsx - Simplified and Cleaned Component
// =======================================================

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { TextInput, PasswordInput, Button, Stack, Alert, Box } from "@mantine/core";
import { IconAlertCircle, IconMail, IconLock, IconLogin } from "@tabler/icons-react";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { trackLoginSuccess, trackLoginFailure, trackInteraction, trackInputChange } = useXapiTracking();
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    trackInteraction("login-form#submit-button", "Tombol Login", currentPageUrl);

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError) {
        const errorMessage = loginError.message === "Invalid login credentials" ? "Email atau password salah." : loginError.message;
        setError(errorMessage);
        trackLoginFailure(email, errorMessage);
        setIsLoading(false); // Pastikan berhenti loading jika gagal
        return;
      }

      if (data.user) {
        trackLoginSuccess({
          id: data.user.id,
          email: data.user.email,
          name: data.user.user_metadata?.name || data.user.email,
        });

        // Logika redirect tetap sama
        const meResponse = await fetch("/api/me", { cache: "no-store" });
        if (meResponse.ok) {
          const me = await meResponse.json();
          const role = String(me?.user?.role || "").toLowerCase();
          const destination = role === "dosen" ? "/auth/dosen-dashboard" : "/auth/dashboard";
          router.push(destination);
          router.refresh();
        } else {
          router.push("/auth/dashboard");
          router.refresh();
        }
      }
    } catch (e: any) {
      const errorMessage = "Terjadi kesalahan yang tidak terduga.";
      setError(errorMessage);
      trackLoginFailure(email, e.message || errorMessage);
    } finally {
      // Pindahkan setIsLoading(false) ke sini jika login berhasil,
      // agar tidak ada race condition dengan redirect.
      // Jika error, isLoading sudah di-set di atas.
    }
  };

  return (
    // Paper dan style rumit dihilangkan, karena sudah ditangani oleh LoginPage.
    // Kita gunakan Box sebagai container sederhana.
    <Box component="form" onSubmit={handleLogin}>
      <Stack gap="md">
            <TextInput
              required
              label="Email"
              placeholder="contoh@email.com"
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
              name="email"
              type="email"
              disabled={isLoading}
              leftSection={<IconMail size={18} />}
              radius="md"
              size="md"
              id="login-email"
              styles={{ label: { fontWeight: 800, marginBottom: 5, color: "#2e2e2e" } }}
              onBlur={(e) => trackInputChange("login-form#email-input", "Input Email", e.currentTarget.value, currentPageUrl)}
            />

        <PasswordInput
          required
          label="Password"
          placeholder="Password Anda"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          name="password"
          disabled={isLoading}
          leftSection={<IconLock size={18} />}
          radius="md"
          size="md"
          id="login-password"
          styles={{ label: { fontWeight: 800, marginBottom: 5, color: "#2e2e2e" } }}
          onBlur={() => trackInputChange("login-form#password-input", "Input Password", "[PROTECTED]", currentPageUrl)}
        />

        {error && (
          <Alert icon={<IconAlertCircle size={18} />} title="Login Gagal" color="red" variant="light" radius="md">
            {error}
          </Alert>
        )}

        <Button
          type="submit"
          fullWidth
          size="md"
          radius="md"
          mt="md" // Beri sedikit jarak dari atas
          loading={isLoading}
          leftSection={!isLoading ? <IconLogin size={20} /> : undefined}
          // Gunakan warna solid dari tema
          color="teal"
        >
          Masuk
        </Button>
      </Stack>
    </Box>
  );
}
