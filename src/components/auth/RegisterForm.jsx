// src/components/auth/RegisterForm.jsx
"use client";

import { useForm } from "@mantine/form";
import { TextInput, PasswordInput, Button, Box, Alert, Radio, Group, NumberInput, Stepper, Paper, Stack, Text, Flex, Checkbox } from "@mantine/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
// 1. Impor hook xAPI
import { useXapiTracking } from "@/hooks/useXapiTracking";

export default function RegisterForm({ agreed, open, onNextStep }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);

  // 2. Inisialisasi hook xAPI
  const { trackUserRegistered, trackRegistrationFailure } = useXapiTracking();

  const form = useForm({
    // ... initialValues dan validate tetap sama
    initialValues: {
      name: "",
      email: "",
      password: "",
      role: "mahasiswa",
      kelas: "",
      github: "",
      nim: "",
      major: "",
      semester: 1,
      faculty: "",
      phone: "",
      nidn: "",
      jabatan: "",
      departemen: "",
    },
    validate: {
      email: (val) => (/^\S+@\S+$/.test(val) ? null : "Email tidak valid"),
      password: (val) => (val.length >= 6 ? null : "Password minimal 6 karakter"),
      name: (val) => (val.length >= 3 ? null : "Nama minimal 3 karakter"),
      nim: (val, values) => (values.role === "mahasiswa" ? (val?.trim() ? null : "NIM wajib diisi") : null),
      nidn: (val, values) => (values.role === "dosen" ? (val?.trim() ? null : "NIDN wajib diisi") : null),
    },
  });

  const goNext = async () => {
    // ... fungsi goNext tetap sama
    const res = form.validate();
    const stepFields = ["name", "email", "password", "role"];
    const hasErr = stepFields.some((f) => res.errors[f]);
    if (hasErr) return;
    setActive(1);
    if (onNextStep) onNextStep();
  };

  const handleSubmit = async (values) => {
    if (!agreed) {
      setError("Anda harus menyetujui Syarat & Ketentuan untuk melanjutkan registrasi");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // ... body request tetap sama
          name: values.name,
          email: values.email,
          password: values.password,
          role: values.role,
          // ...dst
        }),
      });

      const responseJson = await res.json().catch(() => ({}));

      if (!res.ok) {
        const errorMessage = responseJson?.error || `Gagal daftar (${res.status})`;
        // 3. Lacak kegagalan registrasi jika response tidak OK
        trackRegistrationFailure(values.email, errorMessage);
        throw new Error(errorMessage);
      }

      // 4. Lacak keberhasilan registrasi jika response OK
      // Asumsi: responseJson berisi ID user yang baru, misal: { user: { id: '...' } }
      const newUserId = responseJson?.user?.id;
      if (newUserId) {
        trackUserRegistered(newUserId, values.email, values.name);
      } else {
        // Beri peringatan di console jika ID tidak ditemukan, agar mudah di-debug
        console.warn("xAPI Tracking: User ID tidak ditemukan pada respons API. Event 'registered' tidak terkirim.");
      }

      setSuccess(true);
      setTimeout(() => router.push("/auth/login"), 1500);
    } catch (err) {
      // 5. Lacak kegagalan registrasi jika terjadi error di blok catch
      trackRegistrationFailure(values.email, err.message || "Gagal mendaftar");
      setError(err.message || "Gagal mendaftar");
    } finally {
      setLoading(false);
    }
  };

  // ... (JSX untuk success message dan form tetap sama)
  if (success) {
    /* ... */
  }

  return <Box>{/* ... */}</Box>;
}
