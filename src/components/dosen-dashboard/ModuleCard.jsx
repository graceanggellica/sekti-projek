"use client";

import Link from "next/link";
import { Group, Paper, Stack, Text, ThemeIcon, UnstyledButton, Badge, Box } from "@mantine/core";
import { IconBook, IconChevronRight, IconFileText, IconCode, IconChecklist, IconPlayerPlay } from "@tabler/icons-react";

const truncateText = (text, maxLength) => {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
};

const ModuleCard = ({ module }) => {
  const MAX_DESC_LENGTH = 180;
  
  // Deteksi konten yang ada di dalam week ini
  const hasMaterial = !!module.material;
  const hasVideo = !!module.video;
  const hasQuiz = !!module.quiz;
  const hasCoding = !!module.codingTask;

  return (
    <UnstyledButton
      component="a"
      href={`/auth/dosen-dashboard/report/${module.slug}`}
      style={{
        textDecoration: "none",
        display: "block",
      }}
    >
      <Paper
        radius="lg"
        p="lg"
        style={{
          background: "var(--mantine-color-body)",
          border: "1px solid var(--mantine-color-gray-2)",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.04)",
          transition: "all 0.2s ease",
          position: "relative",
          overflow: "hidden"
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translateY(-4px)";
          e.currentTarget.style.boxShadow = "0 12px 30px rgba(0, 0, 0, 0.08)";
          e.currentTarget.style.borderColor = "var(--mantine-color-teal-4)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 4px 16px rgba(0, 0, 0, 0.04)";
          e.currentTarget.style.borderColor = "var(--mantine-color-gray-2)";
        }}
      >
        <Box 
          w={6} 
          h="100%" 
          style={{ position: "absolute", left: 0, top: 0, background: "var(--mantine-color-teal-5)" }} 
        />
        
        <Group gap="xl" wrap="nowrap" align="center" pl="xs">
          <ThemeIcon radius="lg" size={56} variant="light" color="teal">
            <IconBook size={28} stroke={1.5} />
          </ThemeIcon>

          <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Text fw={700} size="lg" c="dark.8">
                {module.title}
              </Text>
              <Group gap="xs" visibleFrom="sm">
                <Text size="sm" c="teal.7" fw={600}>Lihat Analisis Detail</Text>
                <IconChevronRight size={16} color="var(--mantine-color-teal-7)" />
              </Group>
            </Group>
            
            <Text size="sm" c="dimmed" lineClamp={2} style={{ lineHeight: 1.5 }}>
              {truncateText(module.description || "Tidak ada deskripsi", MAX_DESC_LENGTH)}
            </Text>
            
            <Group gap="xs" mt={8}>
              {hasMaterial && (
                <Badge color="blue" variant="light" size="sm" leftSection={<IconFileText size={10} style={{ marginTop: 2 }}/>}>
                  Materi PDF
                </Badge>
              )}
              {hasVideo && (
                <Badge color="red" variant="light" size="sm" leftSection={<IconPlayerPlay size={10} style={{ marginTop: 2 }}/>}>
                  Video Belajar
                </Badge>
              )}
              {hasQuiz && (
                <Badge color="orange" variant="light" size="sm" leftSection={<IconChecklist size={10} style={{ marginTop: 2 }}/>}>
                  Kuis & Evaluasi
                </Badge>
              )}
              {hasCoding && (
                <Badge color="teal" variant="light" size="sm" leftSection={<IconCode size={10} style={{ marginTop: 2 }}/>}>
                  Praktik Coding
                </Badge>
              )}
              {(!hasMaterial && !hasVideo && !hasQuiz && !hasCoding) && (
                <Text size="xs" c="gray.5" fs="italic">Belum ada konten pembelajaran</Text>
              )}
            </Group>
          </Stack>
        </Group>
      </Paper>
    </UnstyledButton>
  );
};

export default ModuleCard;
