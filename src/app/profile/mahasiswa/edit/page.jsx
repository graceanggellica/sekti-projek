// src/app/profile/mahasiswa/edit/page.jsx
"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { TextInput, NumberInput, Select, Button, Group, Card, Stack, Title, Divider, Avatar, FileInput, Text, Box, Flex, ThemeIcon, SimpleGrid, ActionIcon, Menu } from "@mantine/core";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconUpload, IconX, IconUserEdit, IconBook, IconCamera, IconTrash } from "@tabler/icons-react";
import { useXapiTracking } from "@/hooks/useXapiTracking";

const MAJORS = [
  { value: "Informatika", label: "Informatika" },
  { value: "Sistem Informasi", label: "Sistem Informasi" },
  { value: "Teknik Elektro", label: "Teknik Elektro" },
  { value: "Teknik Mesin", label: "Teknik Mesin" },
];

export default function EditMahasiswaProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  const { isReady, trackPageView, trackInputChange, trackInteraction, trackProfileUpdate } = useXapiTracking();
  const debounceTimeout = useRef(null);
  const fileInputRef = useRef(null);

  // --- PELACAKAN xAPI: Siapkan konteks halaman ---
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";
  const profileId = useMemo(() => `/profile/mahasiswa/${userId}`, [userId]);

  const form = useForm({
    initialValues: {
      full_name: "",
      nim: "",
      email: "",
      major: "",
      semester: 1,
      className: "IF-45-01",
      faculty: "Fakultas Teknik",
      phone: "",
      avatarDataUrl: "",
      progress: 80,
    },
    validate: {
      full_name: (v) => (typeof v === 'string' && v.trim().length >= 3 ? null : "Minimal 3 karakter"),
      nim: (v) => (/^\d{5,20}$/.test(String(v || '')) ? null : "NIM harus angka (5–20 digit)"),
      email: (v) => (/^\S+@\S+\.\S+$/.test(String(v || '')) ? null : "Email tidak valid"),
      semester: (v) => (Number(v) >= 1 && Number(v) <= 14 ? null : "Semester 1–14"),
    },
  });

  // Efek untuk memuat data profil (tidak berubah)
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const j = await res.json();
        if (!j?.user) {
          router.push("/auth/login");
          return;
        }
        setUserId(j.user.id);
        const profile = {
          full_name: j.user.name ?? "",
          email: j.user.email ?? "",
          nim: j.user.nim ?? "",
          major: j.user.major ?? "",
          semester: j.user.semester ?? 1,
          className: j.user.className ?? "",
          faculty: j.user.faculty ?? "",
          phone: j.user.phone ?? "",
          avatarDataUrl: j.user.avatarDataUrl ?? "",
        };
        form.setValues({ ...form.values, ...profile });
      } catch (e) {
        console.error("Gagal memuat profil:", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Melacak saat halaman pertama kali dimuat
  useEffect(() => {
    if (isReady) {
      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      trackPageView("Halaman Edit Profil Mahasiswa", currentPageUrl);
    }
  }, [isReady]);

  // Fungsi untuk melacak perubahan input dengan debounce
  const handleDebouncedTrack = (field, value, label) => {
    clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      if (isReady) {
        // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
        trackInputChange(`edit-profile#${field}`, `Input: ${label}`, String(value), currentPageUrl);
      }
    }, 750);
  };

  const handleAvatar = (file) => {
    if (!file) {
      form.setFieldValue("avatarDataUrl", "");
      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      if (isReady) trackInteraction("edit-profile#avatar-clear", "Hapus Foto Profil", currentPageUrl);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 150;
        const MAX_HEIGHT = 150;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Compress as JPEG with 0.7 quality
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
        form.setFieldValue("avatarDataUrl", compressedBase64);
        
        // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
        if (isReady) trackInteraction("edit-profile#avatar-upload", `Upload Foto Profil: ${file.name}`, currentPageUrl);
      };
      img.src = String(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values) => {
    try {
      if (!userId) {
        notifications.show({ title: "Error", message: "User ID tidak ditemukan", color: "red", icon: <IconX size={16} /> });
        return;
      }
      
      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      if (isReady) trackInteraction("edit-profile#submit-button", "Klik Simpan Profil", currentPageUrl);

      const changedFields = Object.keys(values).filter((key) => {
        try { return form.isDirty(key); } catch (e) { return true; }
      });

      const payload = {
        full_name: values.full_name,
        email: values.email,
        nim: values.nim,
        major: values.major,
        semester: Number(values.semester) || null,
        className: values.className,
        faculty: values.faculty,
        phone: values.phone,
        avatarDataUrl: values.avatarDataUrl || null,
      };
      
      const res = await fetch("/api/profile/mahasiswa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || `Gagal menyimpan (${res.status})`);
      }

      // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
      if (isReady) trackProfileUpdate(profileId, changedFields, currentPageUrl);

      notifications.show({ title: "Profil disimpan", message: "Perubahan tersimpan", color: "green", icon: <IconCheck size={16} /> });
      // Gunakan window.location.href agar Navbar juga ikut ter-refresh dan mengambil data foto terbaru
      window.location.href = "/profile/mahasiswa";
    } catch (err) {
      console.error("Submit error:", err);
      notifications.show({ title: "Gagal menyimpan", message: err?.message || "Terjadi kesalahan", color: "red", icon: <IconX size={16} /> });
    }
  };

  const onCancel = () => {
    // --- PELACAKAN xAPI: Ditambahkan konteks halaman ---
    if (isReady) trackInteraction("edit-profile#cancel-button", "Klik Batal Edit Profil", currentPageUrl);
    router.push("/profile/mahasiswa");
  };

  if (loading) return <div style={{ padding: 24, backgroundColor: "#ffffff", minHeight: "100vh" }}>Memuat…</div>;

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "16px", backgroundColor: "#ffffff", minHeight: "calc(100vh - 64px)" }}>
      <style dangerouslySetInnerHTML={{__html: `
        .hover-lift {
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hover-lift:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.08) !important;
          z-index: 20;
        }
        .btn-hover-lift {
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .btn-hover-lift:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 12px rgba(20, 184, 166, 0.3) !important;
        }
      `}} />

      <Title order={3} mb="md" style={{ textAlign: "center", color: "#1f2937", fontWeight: 800 }}>
        Edit Profil Mahasiswa
      </Title>

      <Card className="hover-lift" radius="xl" p={0} withBorder shadow="sm" style={{ backgroundColor: "#ffffff", overflow: "hidden", borderColor: "#f1f5f9" }}>
        {/* Header Pastel Gradient */}
        <Box h={80} style={{ 
          background: "linear-gradient(135deg, #e6fcf5 0%, #ebfbf0 100%)",
          position: "relative"
        }}>
          {/* Gelembung abstrak */}
          <Box pos="absolute" top={-20} right={20} w={80} h={80} style={{ borderRadius: "50%", background: "rgba(20, 184, 166, 0.05)", pointerEvents: "none" }} />
          <Box pos="absolute" bottom={-10} right={80} w={50} h={50} style={{ borderRadius: "50%", background: "rgba(20, 184, 166, 0.08)", pointerEvents: "none" }} />
        </Box>

        <form onSubmit={form.onSubmit(onSubmit)}>
          <Box p={{ base: "md", sm: "lg" }} pt={0} style={{ position: "relative" }}>
            
            {/* Avatar Section */}
            <Flex direction="column" align="center" mt={-40} mb="md">
              <Box style={{ position: "relative" }}>
                <Avatar src={form.values.avatarDataUrl} size={90} radius="100%" style={{ border: "4px solid white", boxShadow: "0 4px 10px rgba(0,0,0,0.05)" }}>
                  {form.values.full_name?.[0]?.toUpperCase()}
                </Avatar>
                
                {/* Hidden File Input */}
                <input 
                  type="file"
                  accept="image/png,image/jpeg"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleAvatar(e.target.files[0]);
                    }
                  }}
                />
                
                <Menu position="bottom-end" shadow="md" width={160} radius="md">
                  <Menu.Target>
                    <ThemeIcon 
                      size={28} 
                      radius="xl" 
                      color="teal.4" 
                      variant="light"
                      className="btn-hover-lift"
                      style={{ display: "none", position: "absolute", bottom: 0, right: 0, cursor: "pointer", border: "2px solid white", boxShadow: "0 2px 5px rgba(0,0,0,0.1)", backgroundColor: "#ccfbf1", color: "#0f766e" }}
                    >
                      <IconCamera size={14} stroke={2} />
                    </ThemeIcon>
                  </Menu.Target>

                  <Menu.Dropdown>
                    <Menu.Item leftSection={<IconUpload size={14} />} onClick={() => fileInputRef.current?.click()}>
                      Ganti Foto
                    </Menu.Item>
                    {form.values.avatarDataUrl && (
                      <Menu.Item color="red" leftSection={<IconTrash size={14} />} onClick={() => handleAvatar(null)}>
                        Hapus Foto
                      </Menu.Item>
                    )}
                  </Menu.Dropdown>
                </Menu>
              </Box>
            </Flex>

            <Stack gap="md">
              
              {/* Seksi Informasi Pribadi */}
              <Box>
                <Group gap="xs" mb="sm">
                  <ThemeIcon variant="light" color="teal.2" size="md" radius="md" style={{ color: "#0f766e", backgroundColor: "#ccfbf1" }}>
                    <IconUserEdit size={16} stroke={2} />
                  </ThemeIcon>
                  <Title order={5} c="dark.7">Informasi Pribadi</Title>
                </Group>
                
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput size="sm" label="Nama Lengkap" placeholder="Nama sesuai identitas" required {...form.getInputProps("full_name")} onKeyUp={(e) => handleDebouncedTrack("full_name", e.currentTarget.value, "Nama Lengkap")} />
                  <TextInput size="sm" label="NIM" placeholder="1234567890" required {...form.getInputProps("nim")} onKeyUp={(e) => handleDebouncedTrack("nim", e.currentTarget.value, "NIM")} />
                  <TextInput size="sm" readOnly label="Email" placeholder="nama@kampus.ac.id" required {...form.getInputProps("email")} style={{ opacity: 0.7 }} />
                  <TextInput size="sm" label="No Telepon" placeholder="08123456789" {...form.getInputProps("phone")} onKeyUp={(e) => handleDebouncedTrack("phone", e.currentTarget.value, "No Telepon")} />
                </SimpleGrid>
              </Box>

              <Divider variant="dashed" color="gray.2" />

              {/* Seksi Data Akademik */}
              <Box>
                <Group gap="xs" mb="sm">
                  <ThemeIcon variant="light" color="indigo.2" size="md" radius="md" style={{ color: "#3730a3", backgroundColor: "#e0e7ff" }}>
                    <IconBook size={16} stroke={2} />
                  </ThemeIcon>
                  <Title order={5} c="dark.7">Data Akademik</Title>
                </Group>
                
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <Select
                    size="sm"
                    label="Jurusan"
                    placeholder="Pilih jurusan"
                    data={MAJORS}
                    searchable
                    {...form.getInputProps("major")}
                    onChange={(value) => {
                      form.setFieldValue("major", value);
                      handleDebouncedTrack("major", value, "Jurusan");
                    }}
                  />
                  <NumberInput
                    size="sm"
                    label="Semester"
                    min={1}
                    max={14}
                    clampBehavior="strict"
                    {...form.getInputProps("semester")}
                    onChange={(value) => {
                      form.setFieldValue("semester", value);
                      handleDebouncedTrack("semester", value, "Semester");
                    }}
                  />
                  <TextInput size="sm" label="Kelas" placeholder="IF-45-01" {...form.getInputProps("className")} onKeyUp={(e) => handleDebouncedTrack("className", e.currentTarget.value, "Kelas")} />
                  <TextInput size="sm" label="Fakultas" placeholder="Fakultas" {...form.getInputProps("faculty")} onKeyUp={(e) => handleDebouncedTrack("faculty", e.currentTarget.value, "Fakultas")} />
                </SimpleGrid>
              </Box>

              {/* Tombol Aksi */}
              <Group justify="flex-end" mt="xs" pt="sm" style={{ borderTop: "1px solid #f8fafc" }}>
                <Button className="btn-hover-lift" type="button" variant="subtle" color="gray.6" size="sm" leftSection={<IconX size={16} stroke={2} />} onClick={onCancel} radius="xl" style={{ fontWeight: 600 }}>
                  Batalkan
                </Button>
                <Button className="btn-hover-lift" type="submit" size="sm" radius="xl" leftSection={<IconCheck size={16} stroke={2} />} style={{ backgroundColor: "#14b8a6", border: 0, boxShadow: "0 4px 10px rgba(20, 184, 166, 0.2)", fontWeight: 600 }}>
                  Simpan Perubahan
                </Button>
              </Group>

            </Stack>
          </Box>
        </form>
      </Card>
    </div>
  );
}
