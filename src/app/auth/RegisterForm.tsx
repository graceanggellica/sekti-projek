// app/auth/RegisterForm.tsx
"use client";

import { useForm } from "@mantine/form";
import { TextInput, PasswordInput, Select, Button, Box, Alert, Radio, Group, NumberInput, Stepper, Paper, Stack, Text, Flex, Checkbox, Loader, ThemeIcon } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { createBrowserClient } from "@supabase/ssr";
import { IconCheck, IconX } from "@tabler/icons-react";

import { ENABLE_DOSEN_REGISTER } from "@/lib/featureFlags";

export default function RegisterForm({ agreed, open }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [passwordVisible, setPasswordVisible] = useState(false);

  // State untuk validasi kode invitation
  const [inviteStatus, setInviteStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");
  const [inviteInfo, setInviteInfo] = useState<{ groupName: string; institutionName: string; groupId: number; classType: string | null } | null>(null);

  const { trackUserRegistered, trackRegistrationFailure, trackInteraction, trackInputChange } = useXapiTracking();
  const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

  const InlineLabel = ({ children, show = false }: any) => (
    <Flex align="center" gap={6} component="span">
      <Text fw={700} size="xs" c="dark.8" component="span">{children}</Text>
      {show && (
        <Text component="span" c="red.6" fw={800} size="xs" style={{ lineHeight: 1 }}>
          &nbsp;*
        </Text>
      )}
    </Flex>
  );

  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  const form = useForm({
    initialValues: {
      name: "",
      email: "",
      password: "",
      invitationCode: "",
      role: "mahasiswa",
      github: "",
      nim: "",
      major: "",
      semester: 1,
      faculty: "",
      phone: "",
      nidn: "",
      jabatan: "",
      departemen: "",
      group_id: null as number | null,
    },
    validate: {
      name: (val) => (val.length < 3 ? "Nama lengkap wajib diisi (minimal 3 karakter)" : null),
      email: (val) => (/^\S+@\S+$/.test(val) ? null : "Format email tidak valid"),
      password: (val) => (val.length < 6 ? "Password minimal 6 karakter" : null),
      invitationCode: () => null,
      phone: (val) => (/^\d{10,15}$/.test(val) ? null : "Nomor telepon wajib diisi (hanya angka, 10-15 digit)"),
      nim: (val, values) => (values.role === "mahasiswa" && !val.trim() ? "NIM wajib diisi" : null),
      major: (val, values) => (values.role === "mahasiswa" && !val.trim() ? "Jurusan wajib diisi" : null),
      faculty: (val, values) => (values.role === "mahasiswa" && !val.trim() ? "Fakultas wajib diisi" : null),
      semester: (val, values) => (values.role === "mahasiswa" && val < 1 ? "Semester minimal 1" : null),
      nidn: (val, values) => (values.role === "dosen" && !val.trim() ? "NIDN wajib diisi" : null),
      jabatan: (val, values) => (values.role === "dosen" && !val.trim() ? "Jabatan wajib diisi" : null),
      departemen: (val, values) => (values.role === "dosen" && !val.trim() ? "Departemen wajib diisi" : null),
    },
  });

  // ── Validasi kode invitation ke database ──────────────────────────────
  const checkInviteCode = async (code: string) => {
    if (!code || code.trim().length === 0) {
      setInviteStatus("idle");
      setInviteInfo(null);
      form.setFieldValue("group_id", null);
      return;
    }

    setInviteStatus("checking");

    try {
      const res = await fetch("/api/check-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });

      const result = await res.json();

      if (result.valid) {
        setInviteStatus("valid");
        setInviteInfo({
          groupId: result.groupId,
          groupName: result.groupName,
          classType: result.classType || null,
          institutionName: result.institutionName,
        });
        form.setFieldValue("group_id", result.groupId);
        form.clearFieldError("invitationCode");
      } else {
        setInviteStatus("invalid");
        setInviteInfo(null);
        form.setFieldValue("group_id", null);
      }
    } catch {
      setInviteStatus("invalid");
      setInviteInfo(null);
      form.setFieldValue("group_id", null);
    }
  };

  const goNext = () => {
    trackInteraction("register-form#next-button", "Klik Tombol Next ke Step Detail", currentPageUrl);

    if (inviteStatus !== "valid") {
      form.setFieldError("invitationCode", "Kode invitation tidak valid atau tidak terdaftar");
      return;
    }

    form.clearFieldError("invitationCode");

    const result = form.validate();
    const step1Fields = ["name", "email", "password"];
    const hasStep1Errors = step1Fields.some((field) => result.errors.hasOwnProperty(field));

    if (!hasStep1Errors) {
      setActive(1);
    }
  };

  const handleSubmit = async (values) => {
    trackInteraction("register-form#submit-button", "Klik Tombol Daftar", currentPageUrl);
    if (!agreed) {
      setError("Anda harus menyetujui Syarat & Ketentuan untuk melanjutkan registrasi");
      return;
    }
    if (!values.group_id) {
      setError("Kode invitation tidak valid. Silakan kembali dan periksa kembali.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Gagal mendaftar. Silakan coba lagi.");
      }
      setSuccess(true);
      if (result.user) {
        trackUserRegistered(result.user.id, result.user.email!, values.name);
      }
      setTimeout(() => router.push("/auth/login"), 1500);
    } catch (err: any) {
      setError(err.message || "Gagal mendaftar");
      trackRegistrationFailure(values.email, err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Alert color="green" mb="md">
        Registrasi berhasil! Anda akan dialihkan ke halaman login.
      </Alert>
    );
  }

  const handleOpenTerms = () => {
    trackInteraction("register-form#terms-link", "Klik Link Syarat & Ketentuan", currentPageUrl);
    open?.();
  };

  const roleProps = form.getInputProps("role");

  return (
    <Box style={{ width: "100%", maxWidth: 620, margin: "0 auto" }}>
      {error && (
        <Alert color="red" mb="sm" radius="md" variant="light">
          {error}
        </Alert>
      )}
      <Paper
        withBorder
        p={12}
        radius={28}
        style={{
          borderColor: "#cbd5e1",
          borderWidth: "1px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.05)",
          background: "#f8fafc"
        }}
      >
        <Paper
          p={20}
          radius={16}
          style={{
            background: "white",
            border: "1px solid #e2e8f0"
          }}
        >
          <Stepper active={active} allowNextStepsSelect={false} size="xs" color="teal.6">

            {/* ── STEP 1 — AKUN ── */}
            <Stepper.Step label={<Text fw={700} c="dark.7" size="xs">Akun</Text>}>
              <Stack gap={8}>
                <TextInput
                  label={<InlineLabel show>Nama Lengkap</InlineLabel>}
                  placeholder="Masukkan nama lengkap"
                  size="sm"
                  {...form.getInputProps("name")}
                  onBlur={(e) => trackInputChange("register-form#name-input", "Nama Lengkap", e.currentTarget.value, currentPageUrl)}
                />
                <TextInput
                  label={<InlineLabel show>Email</InlineLabel>}
                  placeholder="your@email.com"
                  type="email"
                  size="sm"
                  {...form.getInputProps("email")}
                  onBlur={(e) => trackInputChange("register-form#email-input", "Email", e.currentTarget.value, currentPageUrl)}
                />
                <PasswordInput
                  label={<InlineLabel show>Password</InlineLabel>}
                  placeholder="Minimal 6 karakter"
                  size="sm"
                  visible={passwordVisible}
                  onVisibilityChange={setPasswordVisible}
                  {...form.getInputProps("password")}
                  onBlur={(e) => {
                    const val = e.currentTarget.value;
                    setTimeout(() => trackInputChange("register-form#password-input", "Password", val, currentPageUrl), 150);
                  }}
                />

                {/* ── Kode Invitation dengan validasi real-time ── */}
                <Box>
                  <TextInput
                    label={<InlineLabel show>Kode Invitation</InlineLabel>}
                    placeholder="Contoh: SEKTI-IT-2025"
                    size="sm"
                    rightSection={
                      inviteStatus === "checking" ? <Loader size="xs" color="teal" /> :
                        inviteStatus === "valid" ? <ThemeIcon color="teal" size="sm" radius="xl" variant="filled"><IconCheck size={12} /></ThemeIcon> :
                          inviteStatus === "invalid" ? <ThemeIcon color="red" size="sm" radius="xl" variant="filled"><IconX size={12} /></ThemeIcon> :
                            null
                    }
                    styles={{
                      input: {
                        borderColor: inviteStatus === "valid" ? "#10b981" : inviteStatus === "invalid" ? "#ef4444" : undefined,
                        borderWidth: inviteStatus !== "idle" ? "2px" : undefined,
                      }
                    }}
                    {...form.getInputProps("invitationCode")}
                    onBlur={(e) => {
                      checkInviteCode(e.currentTarget.value);
                      trackInputChange("register-form#invitation-code-input", "Kode Invitation", e.currentTarget.value, currentPageUrl);
                    }}
                  />

                  {/* Konfirmasi kelas kalau kode valid */}
                  {inviteStatus === "valid" && inviteInfo && (
                    <Box
                      mt={6}
                      p={10}
                      style={{
                        borderRadius: 10,
                        background: "#ecfdf5",
                        border: "1.5px solid #10b981",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <ThemeIcon color="teal" size="sm" radius="xl" variant="filled">
                        <IconCheck size={12} />
                      </ThemeIcon>
                      <Box>
                        <Text size="xs" fw={700} c="teal.8">Kode valid!</Text>
                        <Text size="xs" c="teal.7">
                          Kamu akan masuk ke: <strong>{inviteInfo.institutionName}</strong> — <strong>{inviteInfo.groupName}</strong>
                        </Text>
                        {inviteInfo.classType && (
                          <Text size="xs" c="teal.7" mt={2}>
                            Kelas: <strong>Kelas {inviteInfo.classType}</strong>
                          </Text>
                        )}
                      </Box>
                    </Box>
                  )}

                  {/* Pesan error kalau kode tidak valid */}
                  {inviteStatus === "invalid" && (
                    <Box
                      mt={6}
                      p={10}
                      style={{
                        borderRadius: 10,
                        background: "#fef2f2",
                        border: "1.5px solid #ef4444",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <ThemeIcon color="red" size="sm" radius="xl" variant="filled">
                        <IconX size={12} />
                      </ThemeIcon>
                      <Box>
                        <Text size="xs" fw={700} c="red.8">Kode tidak terdaftar</Text>
                        <Text size="xs" c="red.7">Silakan hubungi admin untuk mendapatkan kode invitation yang valid.</Text>
                      </Box>
                    </Box>
                  )}
                </Box>

                {/* ── Role Selector ── */}
                <Radio.Group
                  label={<InlineLabel show>Role</InlineLabel>}
                  {...roleProps}
                  onChange={(value) => {
                    roleProps.onChange(value);
                    trackInputChange("register-form#role-radio", "Pilihan Role", value, currentPageUrl);
                  }}
                >
                  <Group mt={4} grow>
                    <Paper
                      p={8}
                      radius="md"
                      style={{
                        cursor: "pointer",
                        backgroundColor: form.values.role === "mahasiswa" ? "#ecfdf5" : "#ffffff",
                        border: `2px solid ${form.values.role === "mahasiswa" ? "#10b981" : "#f1f5f9"}`,
                        transform: form.values.role === "mahasiswa" ? "translateY(-2px)" : "none",
                        boxShadow: form.values.role === "mahasiswa" ? "0 8px 20px rgba(16, 185, 129, 0.15)" : "0 2px 8px rgba(0,0,0,0.02)",
                        transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                      }}
                      onClick={() => {
                        form.setFieldValue("role", "mahasiswa");
                        trackInputChange("register-form#role-radio", "Pilihan Role", "mahasiswa", currentPageUrl);
                      }}
                    >
                      <Group wrap="nowrap" gap="xs">
                        <Radio value="mahasiswa" color="teal.6" style={{ display: "none" }} />
                        <Flex align="center" justify="center" w={28} h={28} style={{ borderRadius: "8px", background: form.values.role === "mahasiswa" ? "#d1fae5" : "#f8fafc", transition: "all 0.3s ease" }}>
                          <Text size="md">🎓</Text>
                        </Flex>
                        <Text fw={700} size="xs" c={form.values.role === "mahasiswa" ? "teal.8" : "dark.8"}>Mahasiswa</Text>
                      </Group>
                    </Paper>

                    {ENABLE_DOSEN_REGISTER && (
                      <Paper
                        p={8}
                        radius="md"
                        style={{
                          cursor: "pointer",
                          backgroundColor: form.values.role === "dosen" ? "#ecfdf5" : "#ffffff",
                          border: `2px solid ${form.values.role === "dosen" ? "#10b981" : "#f1f5f9"}`,
                          transform: form.values.role === "dosen" ? "translateY(-2px)" : "none",
                          boxShadow: form.values.role === "dosen" ? "0 8px 20px rgba(16, 185, 129, 0.15)" : "0 2px 8px rgba(0,0,0,0.02)",
                          transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                        }}
                        onClick={() => {
                          form.setFieldValue("role", "dosen");
                          trackInputChange("register-form#role-radio", "Pilihan Role", "dosen", currentPageUrl);
                        }}
                      >
                        <Group wrap="nowrap" gap="xs">
                          <Radio value="dosen" color="teal.6" style={{ display: "none" }} />
                          <Flex align="center" justify="center" w={28} h={28} style={{ borderRadius: "8px", background: form.values.role === "dosen" ? "#d1fae5" : "#f8fafc", transition: "all 0.3s ease" }}>
                            <Text size="md">🧑‍🏫</Text>
                          </Flex>
                          <Text fw={700} size="xs" c={form.values.role === "dosen" ? "teal.8" : "dark.8"}>Dosen</Text>
                        </Group>
                      </Paper>
                    )}
                  </Group>
                </Radio.Group>

                <Button onClick={goNext} fullWidth color="teal.6" radius="md" h={38} fw={700} size="sm">
                  Lanjutkan
                </Button>
              </Stack>
            </Stepper.Step>

            {/* ── STEP 2 — DETAIL ── */}
            <Stepper.Step label={<Text fw={700} c="dark.7" size="xs">Detail</Text>}>
              <form onSubmit={form.onSubmit(handleSubmit)}>
                <Stack gap="xs" pr="xs">
                  {form.values.role === "mahasiswa" ? (
                    <>
                      <TextInput
                        label={<InlineLabel show>NIM</InlineLabel>}
                        placeholder="Contoh: 2218065"
                        size="xs"
                        {...form.getInputProps("nim")}
                        onBlur={(e) => trackInputChange("register-form#nim-input", "NIM", e.currentTarget.value, currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>Jurusan</InlineLabel>}
                        placeholder="Contoh: Informatika"
                        size="xs"
                        {...form.getInputProps("major")}
                        onBlur={(e) => trackInputChange("register-form#major-input", "Jurusan", e.currentTarget.value, currentPageUrl)}
                      />
                      <NumberInput
                        label={<InlineLabel show>Semester</InlineLabel>}
                        placeholder="Contoh: 3"
                        min={1}
                        max={14}
                        size="xs"
                        {...form.getInputProps("semester")}
                        onBlur={(e) => trackInputChange("register-form#semester-input", "Semester", e.currentTarget.value.toString(), currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>Fakultas</InlineLabel>}
                        placeholder="Contoh: Fakultas Teknik"
                        size="xs"
                        {...form.getInputProps("faculty")}
                        onBlur={(e) => trackInputChange("register-form#faculty-input", "Fakultas", e.currentTarget.value, currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>No. Telepon</InlineLabel>}
                        placeholder="08xxxxxxxxxx"
                        size="xs"
                        {...form.getInputProps("phone")}
                        onBlur={(e) => trackInputChange("register-form#phone-input", "No. Telepon", e.currentTarget.value, currentPageUrl)}
                      />
                    </>
                  ) : (
                    <>
                      <TextInput
                        label={<InlineLabel show>NIDN</InlineLabel>}
                        placeholder="Contoh: 0123456789"
                        size="xs"
                        {...form.getInputProps("nidn")}
                        onBlur={(e) => trackInputChange("register-form#nidn-input", "NIDN", e.currentTarget.value, currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>Jabatan</InlineLabel>}
                        placeholder="Contoh: Lektor"
                        size="xs"
                        {...form.getInputProps("jabatan")}
                        onBlur={(e) => trackInputChange("register-form#jabatan-input", "Jabatan", e.currentTarget.value, currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>Departemen</InlineLabel>}
                        placeholder="Contoh: Informatika"
                        size="xs"
                        {...form.getInputProps("departemen")}
                        onBlur={(e) => trackInputChange("register-form#departemen-input", "Departemen", e.currentTarget.value, currentPageUrl)}
                      />
                      <TextInput
                        label={<InlineLabel show>No. Telepon</InlineLabel>}
                        placeholder="08xxxxxxxxxx"
                        size="xs"
                        {...form.getInputProps("phone")}
                        onBlur={(e) => trackInputChange("register-form#phone-input", "No. Telepon", e.currentTarget.value, currentPageUrl)}
                      />
                    </>
                  )}

                  <Flex align="flex-start" gap={6}>
                    <Checkbox checked={agreed} onChange={() => { }} size="xs" mt={2} disabled color="teal.6" />
                    <Text size="10px" c="dark.6" fw={700} style={{ lineHeight: 1.2 }}>
                      Dengan membuat akun, anda telah menyetujui{" "}
                      <Text component="button" size="10px" c="teal.7" fw={800} onClick={handleOpenTerms} style={{ all: "unset", cursor: "pointer", textDecoration: "underline" }}>
                        Syarat & Ketentuan
                      </Text>{" "}
                      penggunaan aplikasi SEKTI.
                    </Text>
                  </Flex>

                  <Button type="submit" fullWidth loading={loading} color="teal.6" radius="md" h={38} fw={700} size="sm" disabled={!agreed}>
                    Daftar Sekarang
                  </Button>

                  <Button variant="subtle" color="gray" size="xs" onClick={() => setActive(0)}>
                    ← Kembali
                  </Button>
                </Stack>
              </form>
            </Stepper.Step>

          </Stepper>
        </Paper>
      </Paper>
    </Box>
  );
}
