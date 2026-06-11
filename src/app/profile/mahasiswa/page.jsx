// File: src/app/profile/mahasiswa/page.jsx
"use client";

import {
  Avatar,
  Button,
  Divider,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  Title,
  Flex,
  Container,
  Box,
  ThemeIcon,
  Tooltip,
  ActionIcon,
  Badge,
  Card,
  Indicator
} from "@mantine/core";
import {
  IconMail,
  IconPhone,
  IconUser,
  IconSchool,
  IconId,
  IconHash,
  IconLogout,
  IconCertificate,
  IconEdit,
  IconArrowLeft,
  IconBooks,
  IconChartBar,
  IconTrendingUp,
  IconTrendingDown,
  IconMinus,
  IconCamera,
  IconCalendar,
  IconLock
} from "@tabler/icons-react";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useUser } from "@/hooks/useUser";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { clearXapiSessionId } from "@/lib/xapi-session";
import ProfileSkeleton from "@/components/loading/ProfileSkeleton";

function ModernInfoRow({ icon: Icon, label, value, color = "teal" }) {
  return (
    <Group wrap="nowrap" gap="sm" py={0}>
      <ThemeIcon variant="light" color={color} size={32} radius="md">
        <Icon size={16} stroke={1.5} />
      </ThemeIcon>
      <Stack gap={0}>
        <Text size="9px" c="dimmed" fw={700} style={{ textTransform: "uppercase", letterSpacing: "1px" }}>
          {label}
        </Text>
        <Text fw={600} size="xs" c="dark.8" style={{ wordBreak: "break-word" }}>
          {value || "-"}
        </Text>
      </Stack>
    </Group>
  );
}

// --- Komponen Badge Performa ---
function PerformaBadge({ performance }) {
  const config = {
    HIGH: { color: "teal", icon: IconTrendingUp, label: "High" },
    MEDIUM: { color: "yellow", icon: IconMinus, label: "Medium" },
    LOW: { color: "red", icon: IconTrendingDown, label: "Low" },
  };
  const cfg = config[performance?.toUpperCase()] || config.MEDIUM;
  const Icon = cfg.icon;
  return (
    <Badge
      color={cfg.color}
      variant="light"
      size="md"
      radius="sm"
      leftSection={<Icon size={12} stroke={2.5} />}
      fw={700}
    >
      {cfg.label}
    </Badge>
  );
}

// --- Komponen Riwayat Performa ---
function RiwayatPerforma({ userId }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const fetchHistory = async () => {
      try {
        const res = await fetch(`/api/performance-history?user_id=${userId}`);
        const data = await res.json();
        setHistory(data || []);
      } catch (err) {
        console.error("Gagal ambil history:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [userId]);


  const formatTanggal = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const latest = history[0];

  return (
    <Card p="md" radius="xl" withBorder shadow="sm" className="hover-lift" style={{ backgroundColor: '#ecfdf5', borderColor: '#d1fae5', position: 'relative', overflow: 'hidden', display: 'none' }}>
      {/* Gelembung latar belakang */}
      <Box pos="absolute" top={-50} right={100} w={200} h={200} style={{ borderRadius: '50%', background: 'rgba(16, 185, 129, 0.03)', pointerEvents: 'none' }} />
      <Box pos="absolute" bottom={-30} left={-30} w={120} h={120} style={{ borderRadius: '50%', background: 'rgba(16, 185, 129, 0.04)', pointerEvents: 'none' }} />

      <Group mb="md" gap="sm" style={{ position: 'relative', zIndex: 2 }}>
        <ThemeIcon size={28} radius="md" variant="light" color="teal.6">
          <IconChartBar size={16} stroke={2} />
        </ThemeIcon>
        <Title order={6} fw={800} c="dark.8">Riwayat Performa</Title>
      </Group>

      {loading ? (
        <Text size="sm" c="dimmed" ta="center" py="xs">Memuat riwayat...</Text>
      ) : latest ? (
        <Flex justify="space-between" align="flex-end" pos="relative">
          <Stack gap="xs" style={{ zIndex: 2 }}>
            <Group gap="xs">
              <Badge color="teal" variant="filled" size="md" radius="sm" leftSection={<IconTrendingUp size={12} />}>HIGH</Badge>
              <Badge color="gray" variant="light" size="xs" radius="xl" leftSection={<Box w={4} h={4} style={{ borderRadius: '50%', background: '#10b981' }} />}>
                <Text fw={800} c="dark.6">TERBARU</Text>
              </Badge>
            </Group>
            <Text size="xs" c="dimmed" fw={600} mt={0}>
              <IconCalendar size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {formatTanggal(latest.created_at)}
            </Text>
          </Stack>
          
          <Box pos="absolute" bottom={0} left={{ base: "0", sm: "30%" }} right={{ base: "0", sm: "30%" }} h={50}>
             {/* Fake Area Chart SVG */}
             <svg width="100%" height="100%" viewBox="0 0 200 50" preserveAspectRatio="none">
               <path d="M0,50 L0,40 L30,25 L60,35 L100,30 L140,25 L170,10 L200,0 L200,50 Z" fill="rgba(16, 185, 129, 0.15)" />
               <path d="M0,40 L30,25 L60,35 L100,30 L140,25 L170,10 L200,0" fill="none" stroke="#10b981" strokeWidth="2" />
               <circle cx="200" cy="0" r="4" fill="#10b981" />
             </svg>
          </Box>

          <Stack gap={0} ta="right" style={{ zIndex: 2 }}>
            <Text size="11px" c="dimmed" fw={800} tt="uppercase" ls={1}>EQ SCORE</Text>
            <Text fw={800} size="xl" c="teal.6">
              {Number(latest.average_eq).toFixed(4)}
            </Text>
            <Text size="xs" c="dimmed" fw={600}>Cluster {latest.cluster_label}</Text>
          </Stack>
          
          {/* Floating Tooltip */}
          <Box 
            pos="absolute" 
            right={-160} 
            top="50%" 
            style={{ transform: "translateY(-50%)", zIndex: 10 }}
            display={{ base: "none", xl: "block" }}
          >
            <Box 
              px="md" 
              py="sm" 
              style={{ 
                background: "#1e293b", 
                borderRadius: "20px",
                color: "white",
                fontWeight: 600,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 8px 20px rgba(0,0,0,0.15)"
              }}
            >
              <Box w={12} h={12} style={{ borderRadius: "50%", background: "#10b981" }} />
              Performa High 🌟
            </Box>
          </Box>
        </Flex>
      ) : (
        <Stack align="center" py="md" gap="xs">
          <ThemeIcon size={48} radius="xl" variant="light" color="gray">
            <IconChartBar size={24} stroke={1.5} />
          </ThemeIcon>
          <Text size="sm" c="dimmed" ta="center">Belum ada riwayat performa.</Text>
        </Stack>
      )}
    </Card>
  );
}

export default function MahasiswaProfileInfoPage() {
  const [profile, setProfile] = useState(null);
  const { user } = useUser();
  const router = useRouter();
  const { isReady, trackPageView, trackInteraction } = useXapiTracking();

  useEffect(() => {
    const cached = localStorage.getItem("profile:mahasiswa");
    if (cached) {
      try {
        setProfile(JSON.parse(cached));
      } catch {
        setProfile(null);
      }
    }
  }, []);

  const data = useMemo(() => {
    if (user) {
      return {
        full_name: user.full_name || user.user_metadata?.name || "",
        nim: user.nim || "",
        email: user.email || user.user_metadata?.email || "",
        major: user.major || "",
        semester: user.semester ?? "",
        className: user.className || "",
        faculty: user.faculty || "",
        phone: user.phone || "",
        avatarDataUrl: user.avatarDataUrl || "",
        id: user.id || "",
      };
    }
    return profile;
  }, [user, profile]);

  useEffect(() => {
    if (isReady) {
      trackPageView("Halaman Profil Mahasiswa");
    }
  }, [isReady, trackPageView]);

  const handleLogout = async () => {
    if (isReady) {
      trackInteraction("profile/logout-button", "Klik Tombol Logout");
    }
    clearXapiSessionId();
    try {
      await supabase.auth.signOut();
      localStorage.removeItem("profile:mahasiswa");
    } catch (error) {
      console.error("Gagal melakukan logout:", error);
    } finally {
      router.push("/auth/login");
    }
  };

  if (!data) return (
    <Box pb={20} style={{ minHeight: "100vh", backgroundColor: "#fbfcfd" }}>
      <Container size="lg" pt={20} pb={20}>
        <ProfileSkeleton />
      </Container>
    </Box>
  );

  return (
    <Box pb={20} style={{ minHeight: "100vh", backgroundColor: "#fbfcfd" }}>
      <style dangerouslySetInnerHTML={{__html: `
        .hover-lift {
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hover-lift:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.05) !important;
          z-index: 20;
        }
      `}} />

      <Container size="lg" pt={20} pb={20}>
        <Stack gap="md">

          {/* Kartu Identitas Utama */}
          <Card radius="xl" p={0} withBorder shadow="sm" className="hover-lift" style={{ backgroundColor: '#fff', overflow: 'visible', zIndex: 2 }}>
            {/* Header Gradient Pattern */}
            <Box h={80} style={{ 
              background: 'linear-gradient(135deg, #e6fcf5 0%, #ebfbf0 100%)',
              borderTopLeftRadius: 'var(--mantine-radius-xl)',
              borderTopRightRadius: 'var(--mantine-radius-xl)',
              position: 'relative',
              overflow: 'hidden'
            }}>
               <Box pos="absolute" top={-30} right={80} w={150} h={150} style={{ borderRadius: '50%', background: 'rgba(20, 184, 166, 0.04)' }} />
               <Box pos="absolute" top={20} right={20} w={80} h={80} style={{ borderRadius: '50%', background: 'rgba(20, 184, 166, 0.06)' }} />
            </Box>

            <Box px={{ base: "md", sm: 30 }} pb="md" pt={0} style={{ marginTop: -40, position: 'relative', zIndex: 2 }}>
              <Flex justify="space-between" align="flex-start" direction={{ base: "column", md: "row" }} gap="md">
                <Group gap="md" wrap="nowrap">
                  <Indicator 
                    inline 
                    size={28} 
                    offset={14} 
                    position="bottom-end" 
                    color="teal.5" 
                    withBorder 
                    label={<IconCamera size={14} />}
                    disabled
                  >
                    <Avatar
                      src={data.avatarDataUrl}
                      size={100}
                      radius={100}
                      color="teal"
                      variant="light"
                      style={{
                        border: "4px solid #fff",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                        backgroundColor: '#fff',
                      }}
                    >
                      <Text size="xl" fw={800} c="teal.6" style={{ fontSize: '36px' }}>{data.full_name?.[0]?.toUpperCase()}</Text>
                    </Avatar>
                  </Indicator>

                  <Stack gap={2} mt={40}>
                    <Title order={3} fw={800} c="dark.8">
                      {data.full_name}
                    </Title>
                    <Group gap="xs">
                      <Badge color="teal.6" variant="filled" size="sm" radius="xl" fw={800}>MAHASISWA</Badge>
                      <Text c="dark.6" fw={600} size="xs">NIM: {data.nim}</Text>
                    </Group>
                  </Stack>
                </Group>

                <Button 
                  variant="default" 
                  mt={{ base: 0, md: 40 }}
                  radius="xl" 
                  size="sm"
                  onClick={() => router.push("/profile/mahasiswa/edit")}
                  leftSection={<IconEdit size={16} color="var(--mantine-color-teal-6)" />}
                  style={{ borderColor: 'var(--mantine-color-gray-3)', color: 'var(--mantine-color-dark-6)', fontWeight: 600, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'none' }}
                >
                  Edit Profil
                </Button>
              </Flex>
            </Box>

            <Divider color="gray.1" mt={0} />

            <Box p="sm" style={{ backgroundColor: "#ffffff", borderBottomLeftRadius: 'var(--mantine-radius-xl)', borderBottomRightRadius: 'var(--mantine-radius-xl)' }}>
              <Grid justify="center" grow gutter={0}>
                <Grid.Col span={6} ta="center">
                  <Group justify="center" gap="sm">
                    <ThemeIcon variant="light" color="teal.1" size={32} radius="xl" style={{ color: 'var(--mantine-color-teal-7)' }}>
                      <IconSchool size={16} stroke={1.5} />
                    </ThemeIcon>
                    <Stack gap={0} ta="left">
                      <Text size="9px" c="dimmed" fw={800} tt="uppercase" ls={1}>KELAS</Text>
                      <Text fw={800} size="sm" c="dark.8">{data.className || "IT"}</Text>
                    </Stack>
                  </Group>
                </Grid.Col>
                <Grid.Col span={6} ta="center" style={{ borderLeft: "1px solid rgba(0,0,0,0.06)" }}>
                  <Group justify="center" gap="sm">
                    <ThemeIcon variant="light" color="teal.1" size={32} radius="xl" style={{ color: 'var(--mantine-color-teal-7)' }}>
                      <IconCalendar size={16} stroke={1.5} />
                    </ThemeIcon>
                    <Stack gap={0} ta="left">
                      <Text size="9px" c="dimmed" fw={800} tt="uppercase" ls={1}>SEMESTER</Text>
                      <Text fw={800} size="sm" c="dark.8">{data.semester || "6"}</Text>
                    </Stack>
                  </Group>
                </Grid.Col>
              </Grid>
            </Box>
          </Card>

          {/* Kartu Detail Informasi (2 Kolom) */}
          <Flex gap="md" direction={{ base: "column", md: "row" }} align="stretch">
            {/* Info Akademik */}
            <Card p="md" radius="xl" withBorder shadow="sm" className="hover-lift" style={{ flex: 1, backgroundColor: '#f8fafc', position: 'relative', overflow: 'hidden' }}>
              {/* Gelembung latar belakang */}
              <Box pos="absolute" top={-30} right={-30} w={100} h={100} style={{ borderRadius: '50%', background: 'rgba(99, 102, 241, 0.04)', pointerEvents: 'none' }} />

              <Group mb="sm" gap="sm" style={{ position: 'relative', zIndex: 2 }}>
                <ThemeIcon size={28} radius="md" variant="filled" color="indigo.5">
                  <IconSchool size={16} stroke={2} />
                </ThemeIcon>
                <Title order={6} fw={800} c="indigo.9">Informasi Akademik</Title>
              </Group>
              
              <Flex justify="space-between" align="center" style={{ position: 'relative', zIndex: 2 }}>
                <Stack gap="xs" w="100%">
                  <ModernInfoRow icon={IconSchool} label="JURUSAN" value={data.major || "Sistem Informasi"} color="indigo" />
                  <ModernInfoRow icon={IconCertificate} label="FAKULTAS" value={data.faculty || "Sistem Informasi"} color="indigo" />
                  <ModernInfoRow icon={IconHash} label="NOMOR INDUK MAHASISWA (NIM)" value={data.nim} color="indigo" />
                </Stack>
              </Flex>
            </Card>

            {/* Kontak Person */}
            <Card p="md" radius="xl" withBorder shadow="sm" className="hover-lift" style={{ flex: 1, backgroundColor: '#f0fdf4', position: 'relative', overflow: 'hidden' }}>
              {/* Gelembung latar belakang */}
              <Box pos="absolute" top={40} right={-20} w={80} h={80} style={{ borderRadius: '50%', background: 'rgba(20, 184, 166, 0.05)', pointerEvents: 'none' }} />

              <Group mb="sm" gap="sm" style={{ position: 'relative', zIndex: 2 }}>
                <ThemeIcon size={28} radius="md" variant="filled" color="teal.5">
                  <IconUser size={16} stroke={2} />
                </ThemeIcon>
                <Title order={6} fw={800} c="teal.9">Kontak Person</Title>
              </Group>
              
              <Flex justify="space-between" align="center" style={{ position: 'relative', zIndex: 2 }}>
                <Stack gap="xs" w="100%">
                  <ModernInfoRow icon={IconMail} label="ALAMAT EMAIL" value={data.email} color="teal" />
                  <ModernInfoRow icon={IconPhone} label="NOMOR TELEPON" value={data.phone} color="teal" />
                </Stack>
              </Flex>
            </Card>
          </Flex>

          {/* ── CARD RIWAYAT PERFORMA (BARU) ─────────── */}
          <RiwayatPerforma userId={data.id} />

          {/* Navigasi Footer & Logout */}
          <Card p="sm" radius="xl" withBorder shadow="sm" className="hover-lift" style={{ backgroundColor: '#fff' }} mt={0}>
            <Group justify="space-between" px="xs">
              <Button
                variant="subtle"
                color="teal.7"
                size="sm"
                leftSection={<IconArrowLeft size={16} stroke={2.5} />}
                onClick={() => router.back()}
                styles={{
                  root: {
                    paddingLeft: 4,
                    "&:hover": {
                      backgroundColor: "transparent",
                      transform: "translateX(-4px)",
                    },
                    transition: "transform 0.2s ease",
                  },
                }}
              >
                Kembali
              </Button>

              <Group gap="md">
                <Text size="xs" c="dimmed" fw={600} visibleFrom="sm">
                  Selesai dengan aktivitas Anda?
                </Text>
                <Button
                  color="red"
                  variant="light"
                  size="sm"
                  radius="md"
                  leftSection={<IconLogout size={16} stroke={2.5} />}
                  onClick={handleLogout}
                  style={{ transition: "all 0.2s ease" }}
                  styles={{
                    root: {
                      "&:hover": {
                        backgroundColor: "var(--mantine-color-red-6)",
                        color: "white",
                        transform: "translateY(-2px)"
                      }
                    }
                  }}
                >
                  Logout
                </Button>
              </Group>
            </Group>
          </Card>

        </Stack>
      </Container>
    </Box>
  );
}