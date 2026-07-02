// File: src/app/profile/dosen/edit/page.jsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, Button, Divider, Grid, Group, Paper, Stack, TextInput, Title, FileInput, Select, ActionIcon, Box } from "@mantine/core";
import { supabase } from "@/lib/supabase";
import { useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconUpload, IconX, IconTrash, IconPlus } from "@tabler/icons-react";

const LS_KEY = "profile:dosen";
const JABATAN = ["Asisten Ahli", "Lektor", "Lektor Kepala", "Guru Besar", "Asisten Profesor", "Associate Professor", "Professor"];

// helper id stabil
const makeId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
const newMengajarRow = () => ({ id: makeId(), label: "", keterangan: "" });

// Hoist Mengajar editor to top-level to keep component identity stable.
// Defining it inside the page component causes remounts on each render
// which leads to input focus being lost after first keystroke.
function MengajarEditor({ form }) {
  return (
    <Stack gap="sm">
      {form.values.mengajar.map((row, idx) => (
        <Grid key={row.id} align="end">
          <Grid.Col span={{ base: 12, sm: 4 }}>
            <TextInput label="Label Kelas" placeholder="Kelas A" {...form.getInputProps(`mengajar.${idx}.label`)} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 7 }}>
            <TextInput label="Keterangan" placeholder="Semester Ganjil 2024" {...form.getInputProps(`mengajar.${idx}.keterangan`)} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, sm: 1 }}>
            <ActionIcon
              variant="light"
              color="red"
              aria-label="hapus"
              onClick={() => {
                const next = form.values.mengajar.filter((_, i) => i !== idx);
                form.setFieldValue("mengajar", next.length ? next : [newMengajarRow()]);
              }}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Grid.Col>
        </Grid>
      ))}
      <Button leftSection={<IconPlus size={16} />} variant="light" onClick={() => form.setFieldValue("mengajar", [...form.values.mengajar, newMengajarRow()])}>
        Tambah Baris
      </Button>
    </Stack>
  );
}

export default function EditDosenProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);

  const form = useForm({
    initialValues: {
      full_name: "",
      nidn: "",
      jabatan: "",
      departemen: "",
      email: "",
      phone: "",
      avatarDataUrl: "",
      mengajar: [newMengajarRow()], // ← ada id stabil
    },
    validate: {
      full_name: (v) => (v.trim().length < 3 ? "Minimal 3 karakter" : null),
      nidn: (v) => (/^\d{5,20}$/.test(v) ? null : "NIDN harus angka (5–20 digit)"),
      email: (v) => (/^\S+@\S+\.[\w-]+$/.test(v) ? null : "Email tidak valid"),
      phone: (v) => (v && !/^\+?[0-9\s-]{7,}$/.test(v) ? "Nomor tidak valid" : null),
    },
  });

  // Prefill dari Supabase; fallback ke localStorage untuk riwayat mengajar
  useEffect(() => {
    const load = async () => {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error) throw error;
        if (!user) {
          router.push("/auth/login");
          return;
        }
        setUserId(user.id);

        // ambil users + dosen
        const { data: userRow } = await supabase.from("users").select("name, email").eq("id", user.id).single();

        const { data: dosenRow } = await supabase.from("dosen").select("nidn, jabatan, departemen, phone, avatarDataUrl").eq("id", user.id).single();

        const profile = {
          full_name: userRow?.name ?? "",
          email: userRow?.email ?? "",
          ...dosenRow,
        };

        form.setValues({
          ...form.values,
          ...profile,
        });

        // muat riwayat mengajar dari localStorage supaya tidak hilang walaupun belum terhubung DB
        try {
          const cached = localStorage.getItem(LS_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            const fixed = Array.isArray(parsed.mengajar) ? parsed.mengajar.map((r) => ({ id: r.id ?? makeId(), label: r.label ?? "", keterangan: r.keterangan ?? "" })) : form.values.mengajar;
            form.setFieldValue("mengajar", fixed);
          }
        } catch {}
      } catch {
        // fallback penuh dari cache lokal
        try {
          const cached = localStorage.getItem(LS_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            const fixed = Array.isArray(parsed.mengajar) ? parsed.mengajar.map((r) => ({ id: r.id ?? makeId(), label: r.label ?? "", keterangan: r.keterangan ?? "" })) : form.values.mengajar;
            form.setValues({ ...form.values, ...parsed, mengajar: fixed });
          }
        } catch {}
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAvatar = (file) => {
    if (!file) return form.setFieldValue("avatarDataUrl", "");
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

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
        form.setFieldValue("avatarDataUrl", compressedBase64);
      };
      img.src = String(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values) => {
    if (!userId) return;
    try {
      const payload = {
        full_name: values.full_name,
        nidn: values.nidn,
        jabatan: values.jabatan,
        departemen: values.departemen,
        email: values.email,
        phone: values.phone,
        avatarDataUrl: values.avatarDataUrl || null,
      };

      // update users
      const { error: userErr } = await supabase.from("users").update({ name: values.full_name, email: values.email }).eq("id", userId);
      if (userErr) throw userErr;

      // upsert dosen
      const { error: dosenErr } = await supabase
        .from("dosen")
        .upsert([{ id: userId, nidn: values.nidn, jabatan: values.jabatan, departemen: values.departemen, phone: values.phone, avatarDataUrl: values.avatarDataUrl || null }], { onConflict: "id" });
      if (dosenErr) throw dosenErr;

      // simpan riwayat mengajar di localStorage (belum ada tabel khusus)
      try {
        localStorage.setItem(LS_KEY, JSON.stringify({ mengajar: values.mengajar, ...payload }));
      } catch {}

      notifications.show({
        title: "Profil dosen disimpan",
        message: "Perubahan tersimpan",
        color: "green",
        icon: <IconCheck size={16} />,
      });
      router.push("/profile/dosen");
    } catch (err) {
      notifications.show({
        title: "Gagal menyimpan",
        message: err?.message || "Terjadi kesalahan",
        color: "red",
        icon: <IconX size={16} />,
      });
    }
  };

  if (loading) return <Box p="lg">Memuat…</Box>;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <Title order={2} mb="md">
        Edit Profil Dosen
      </Title>

      <Paper withBorder p="lg" radius="lg">
        <form onSubmit={form.onSubmit(onSubmit)}>
          <Stack gap="md">
            <Group align="center" gap="lg">
              <Avatar src={form.values.avatarDataUrl} size={96} radius="xl">
                {form.values.full_name?.[0]?.toUpperCase()}
              </Avatar>
              <FileInput label="Foto Profil" placeholder="Upload gambar (opsional)" leftSection={<IconUpload size={16} />} accept="image/png,image/jpeg" onChange={handleAvatar} clearable w={320} />
            </Group>

            <Divider />

            <Grid>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="Nama Lengkap" placeholder="Dr. Dosen A" required {...form.getInputProps("full_name")} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="NIDN" placeholder="1234567890" required {...form.getInputProps("nidn")} />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Select label="Jabatan" data={JABATAN} searchable clearable placeholder="Pilih jabatan" {...form.getInputProps("jabatan")} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="Departemen" placeholder="Ilmu Komputer" {...form.getInputProps("departemen")} />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="Email" placeholder="dosen@kampus.ac.id" required {...form.getInputProps("email")} />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <TextInput label="No Telepon" placeholder="0812xxxx" {...form.getInputProps("phone")} />
              </Grid.Col>
            </Grid>

            <Title order={5} mt="sm">
              Riwayat Mengajar
            </Title>
            <MengajarEditor form={form} />

            <Group justify="flex-end" mt="sm">
              <Button type="button" variant="light" color="gray" leftSection={<IconX size={16} />} onClick={() => router.back()}>
                Batal
              </Button>
              <Button type="submit">Simpan</Button>
            </Group>
          </Stack>
        </form>
      </Paper>
    </div>
  );
}
