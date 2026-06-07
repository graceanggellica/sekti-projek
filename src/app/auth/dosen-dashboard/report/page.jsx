"use client";

import ModuleCard from "@/components/dosen-dashboard/ModuleCard";
import { useState, useEffect } from "react";
import { Loader, Center, Paper, Text, Stack, Group, Title, Badge, SimpleGrid } from "@mantine/core";

// Daftar materi yang akan ditampilkan di halaman ini
// const modules = [
//   {
//     title: "Introduction to OOP",
//     description: "Mahasiswa mampu memahami konsep OOP melalui representasi dasar dan studi kasus yang menekankan karakteristik pemrograman.",
//     progress: 75,
//     classSummary: "Kelas 01 | 80%",
//     taskSummary: "Tugas 01 | 85%",
//   },
//   {
//     title: "Class and Object",
//     description: "Mahasiswa mampu memahami konsep dan relasi antar objek dalam OOP sekaligus mampu menyusun skenario aplikasi pemrograman.",
//     progress: 72,
//     classSummary: "Kelas 01 | 60%",
//     taskSummary: "Tugas 01 | 81%",
//   },
//   {
//     title: "Inheritance & Polymorphism",
//     description: "Konsep lanjutan mengenai pewarisan sifat dan polimorfisme dalam OOP.",
//     progress: 50,
//     classSummary: "Kelas 02 | 50%",
//     taskSummary: "Tugas 02 | 50%",
//   },
//   {
//     title: "Encapsulation",
//     description: "Membungkus data dan metode yang bekerja pada data tersebut dalam satu unit.",
//     progress: 30,
//     classSummary: "Kelas 02 | 30%",
//     taskSummary: "Tugas 02 | 30%",
//   },
// ];

// Perhatikan, komponennya hanya berisi konten yang ingin ditampilkan.
// Tidak perlu ada Box, Flex, Sidebar, atau Navbar lagi di sini.
export default function MaterialsPage() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMaterials = async () => {
      try {
        const response = await fetch("/api/weeks");

        if (!response.ok) {
          throw new Error("Gagal Mengambil data dari server");
        }
        const data = await response.json();
        setModules(data.weeks);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMaterials();
  }, []);

  if (loading) {
    return (
      <Center style={{ height: "500" }}>
        <Loader color="teal" />
      </Center>
    );
  }

  if (error) {
    return (
      <Paper withBorder p="xl" radius="md" shadow="sm">
        <Text c="red" ta="center">
          Error: {error}
        </Text>
      </Paper>
    );
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Stack gap={0}>
          <Title order={2} fw={700}>Laporan Progres Materi</Title>
          <Text c="dimmed" size="sm">Pantau kemajuan mahasiswa pada setiap modul pembelajaran</Text>
        </Stack>
        <Badge variant="light" color="teal" size="lg" radius="sm">
          {modules.length} Total Modul
        </Badge>
      </Group>

      <Stack gap="md">
        {modules.map((module, index) => (
          <ModuleCard key={`${module.id}-${index}`} module={module} />
        ))}
      </Stack>
    </Stack>

  );
}

