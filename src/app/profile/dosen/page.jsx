// File: src/app/profile/dosen/page.jsx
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
  ScrollArea,
  List,
  Center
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
  IconBriefcase,
  IconBook
} from "@tabler/icons-react";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useUser } from "@/hooks/useUser";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { clearXapiSessionId } from "@/lib/xapi-session";
import TeacherProfileSkeleton from "@/components/loading/TeacherProfileSkeleton";

// Cek apakah value terisi
function hasVal(v) {
  return v && String(v).trim() !== "" && v !== "-";
}

// --- Komponen Baris Informasi — hanya tampil jika ada value ---
function ModernInfoRow({ icon: Icon, label, value, color = "teal" }) {
  if (!hasVal(value)) return null;
  return (
    <Group wrap="nowrap" gap="md" py={10} style={{ borderBottom: "1px dashed var(--mantine-color-gray-2)" }}>
      <ThemeIcon variant="light" color={color} size={42} radius="lg">
        <Icon size={20} stroke={1.5} />
      </ThemeIcon>
      <Stack gap={2}>
        <Text size="xs" c="dimmed" fw={600} tt="uppercase" letterSpacing={0.5}>
          {label}
        </Text>
        <Text fw={600} size="sm" c="dark.7">
          {value}
        </Text>
      </Stack>
    </Group>
  );
}

export default function DosenProfilePage() {
  const [profile, setProfile] = useState(null);
  const { user } = useUser();
  const router = useRouter();
  const { isReady, trackPageView, trackInteraction } = useXapiTracking();

  useEffect(() => {
    const cached = localStorage.getItem("profile:dosen");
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
        full_name: user.full_name || "",
        nidn: user.nidn || "",
        jabatan: user.jabatan || "",
        departemen: user.departemen || "",
        email: user.email || "",
        phone: user.phone || "",
        avatarDataUrl: user.avatarDataUrl || "",
        mengajar: user.mengajar || [],
      };
    }
    return profile;
  }, [user, profile]);

  useEffect(() => {
    if (isReady) {
      trackPageView("Halaman Profil Dosen");
    }
  }, [isReady, trackPageView]);

  const handleLogout = async () => {
    if (isReady) {
      trackInteraction("profile/logout-button", "Klik Tombol Logout (Dosen)");
    }
    clearXapiSessionId();
    try {
      await supabase.auth.signOut();
      localStorage.removeItem("profile:dosen");
    } catch (error) {
      console.error("Gagal melakukan logout:", error);
    } finally {
      router.push("/auth/login");
    }
  };

  if (!data) return <TeacherProfileSkeleton />;

  return (
    <Box pb={60}>
      {/* ── HEADER HERO (Creative Geometric) ────────────────────────────────────────── */}
      <Box 
        style={{ 
          background: "linear-gradient(120deg, var(--mantine-color-teal-7) 0%, var(--mantine-color-cyan-5) 100%)",
          backgroundImage: "radial-gradient(circle at 10% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 20%), radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 20%)",
          height: 180,
          position: "relative",
          borderRadius: "0 0 40px 40px",
          boxShadow: "0 10px 30px rgba(5, 150, 105, 0.15)"
        }}
      >
        <Container size="md" h="100%" pt="md">
          <Group align="center" justify="space-between">
            <Button 
              variant="transparent" 
              color="white" 
              size="sm" 
              radius="xl"
              leftSection={<IconArrowLeft size={16} />}
              onClick={() => router.back()}
              style={{ transition: "transform 0.2s" }}
              styles={{ root: { "&:hover": { transform: "translateY(-2px)", backgroundColor: "rgba(255,255,255,0.1)" } } }}
            >
              Kembali
            </Button>
            <Tooltip label="Edit Profil (Segera Hadir)" position="left" withArrow>
              <ActionIcon variant="light" color="white" size="lg" radius="xl" style={{ backgroundColor: "rgba(255,255,255,0.2)", backdropFilter: "blur(4px)", transition: "transform 0.2s" }} styles={{ root: { "&:hover": { transform: "translateY(-2px) rotate(15deg)", backgroundColor: "rgba(255,255,255,0.3)" } } }}>
                <IconEdit size={18} color="white" />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Container>
      </Box>

      {/* ── KONTEN PROFIL ─────────────────────────────────────────────── */}
      <Container size="md" mt={-80} style={{ position: "relative", zIndex: 2 }}>
        <Stack gap="lg">
          {/* Kartu Identitas Utama (Overlap style) */}
          <Paper radius="xl" p={0} withBorder shadow="sm" style={{ overflow: "hidden", background: "rgba(255, 255, 255, 0.98)", backdropFilter: "blur(10px)" }}>
             <Box p={{ base: "xl", md: 30 }}>
                <Flex align="center" gap={30} direction={{ base: "column", sm: "row" }} ta={{ base: "center", sm: "left" }}>
                  <Avatar 
                    src={data.avatarDataUrl} 
                    size={110} 
                    radius="xl" 
                    color="teal" 
                    variant="light"
                    style={{ 
                      border: "4px solid white", 
                      boxShadow: "0 8px 25px rgba(5, 150, 105, 0.15)",
                      backgroundColor: "var(--mantine-color-teal-0)"
                    }}
                  >
                    <Title order={2} c="teal.8" fw={600}>{data.full_name?.[0]?.toUpperCase()}</Title>
                  </Avatar>
                  <Stack gap={4} style={{ flex: 1 }}>
                    <Group gap="xs" justify={{ base: "center", sm: "flex-start" }}>
                      <Title order={3} fw={700} c="dark.8">{data.full_name}</Title>
                      <Badge color="teal" variant="light" size="sm" radius="sm">Aktif Mengajar</Badge>
                    </Group>
                    <Group gap="sm" justify={{ base: "center", sm: "flex-start" }} mt={2}>
                      <Badge color="cyan" variant="dot" size="md" radius="md" fw={600}>DOSEN PENDIDIK</Badge>
                      <Text size="sm" c="dimmed" fw={500} display="flex" style={{ alignItems: "center", gap: 4 }}>
                        <IconId size={14} /> {data.nidn || "NIDN Belum Terdaftar"}
                      </Text>
                    </Group>
                  </Stack>
                </Flex>
             </Box>
             
             {/* Info Strip — hanya tampil jika ada jabatan ATAU departemen */}
             {(hasVal(data.jabatan) || hasVal(data.departemen)) && (
             <Box bg="var(--mantine-color-gray-0)" py="md" style={{ borderTop: "1px dashed var(--mantine-color-gray-3)" }}>
                <Grid justify="center" grow m={0}>
                   {hasVal(data.jabatan) && (
                   <Grid.Col span={{ base: 12, sm: hasVal(data.departemen) ? 6 : 12 }} ta="center">
                      <Text size="xs" c="dimmed" fw={700} tt="uppercase" letterSpacing={0.5}>Jabatan Fungsional</Text>
                      <Text fw={600} size="md" c="teal.9" mt={2}>{data.jabatan}</Text>
                   </Grid.Col>
                   )}
                   {hasVal(data.departemen) && (
                   <Grid.Col span={{ base: 12, sm: hasVal(data.jabatan) ? 6 : 12 }} ta="center" style={{ borderLeft: hasVal(data.jabatan) ? "1px dashed var(--mantine-color-gray-3)" : "none" }}>
                      <Text size="xs" c="dimmed" fw={700} tt="uppercase" letterSpacing={0.5}>Fakultas / Prodi</Text>
                      <Text fw={600} size="md" c="teal.9" mt={2}>{data.departemen}</Text>
                   </Grid.Col>
                   )}
                </Grid>
             </Box>
             )}
          </Paper>

          <Grid gutter="lg">
             {/* Kartu Detail Informasi */}
             <Grid.Col span={{ base: 12, md: 7 }}>
                <Stack gap="lg">
                   {/* Kartu Kepegawaian — tampil jika ada salah satu field */}
                   {(hasVal(data.jabatan) || hasVal(data.nidn) || hasVal(data.departemen)) && (
                   <Paper p="lg" radius="xl" withBorder shadow="xs" style={{ transition: "all 0.3s" }} styles={{ root: { "&:hover": { borderColor: "var(--mantine-color-teal-3)", transform: "translateY(-2px)" } } }}>
                      <Group gap="sm" mb="lg">
                         <ThemeIcon variant="light" color="teal" size={32} radius="lg">
                           <IconBriefcase size={18} />
                         </ThemeIcon>
                         <Text fw={700} size="md" c="dark.7">Informasi Kepegawaian</Text>
                      </Group>
                      <Stack gap={0}>
                         <ModernInfoRow icon={IconUser} label="Pangkat / Jabatan" value={data.jabatan} />
                         <ModernInfoRow icon={IconHash} label="NIDN / NIP" value={data.nidn} />
                         <ModernInfoRow icon={IconSchool} label="Unit Kerja / Prodi" value={data.departemen} />
                      </Stack>
                   </Paper>
                   )}

                   {/* Kartu Kontak — selalu tampil karena email pasti ada */}
                   <Paper p="lg" radius="xl" withBorder shadow="xs" style={{ transition: "all 0.3s" }} styles={{ root: { "&:hover": { borderColor: "var(--mantine-color-blue-3)", transform: "translateY(-2px)" } } }}>
                      <Group gap="sm" mb="lg">
                         <ThemeIcon variant="light" color="blue" size={32} radius="lg">
                           <IconMail size={18} />
                         </ThemeIcon>
                         <Text fw={700} size="md" c="dark.7">Kontak & Akses</Text>
                      </Group>
                      <Stack gap={0}>
                         <ModernInfoRow icon={IconMail} label="Email Terdaftar" value={data.email} color="blue" />
                         <ModernInfoRow icon={IconPhone} label="Nomor Telepon" value={data.phone} color="blue" />
                      </Stack>
                   </Paper>
                </Stack>
             </Grid.Col>

             <Grid.Col span={{ base: 12, md: 5 }}>
                <Paper p="lg" radius="xl" withBorder shadow="xs" h="100%" display="flex" style={{ flexDirection: "column", transition: "all 0.3s" }} styles={{ root: { "&:hover": { borderColor: "var(--mantine-color-orange-3)", transform: "translateY(-2px)" } } }}>
                   <Group justify="space-between" mb="lg">
                      <Group gap="sm">
                         <ThemeIcon variant="light" color="orange" size={32} radius="lg">
                           <IconBook size={18} />
                         </ThemeIcon>
                         <Text fw={700} size="lg" c="dark.7">Kelas Diampu</Text>
                      </Group>
                      {data.mengajar && data.mengajar.length > 0 && (
                         <Badge color="orange" variant="light" size="sm" radius="sm">{data.mengajar.length} Kelas</Badge>
                      )}
                   </Group>
                   
                   <Box style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                     {data.mengajar && data.mengajar.length > 0 ? (
                        <ScrollArea.Autosize mah={400} type="auto">
                           <Stack gap="sm">
                             {data.mengajar.map((m, i) => (
                               <Paper key={i} withBorder p="sm" radius="md" bg="orange.0" style={{ borderLeft: "3px solid var(--mantine-color-orange-5)" }}>
                                 <Group wrap="nowrap" gap="md">
                                   <IconCertificate size={24} color="var(--mantine-color-orange-5)" style={{ opacity: 0.7 }} />
                                   <Stack gap={0}>
                                      <Text fw={600} size="sm" c="dark.8">{m.keterangan}</Text>
                                      <Text size="xs" c="orange.8" fw={500}>{m.label}</Text>
                                   </Stack>
                                 </Group>
                               </Paper>
                             ))}
                           </Stack>
                        </ScrollArea.Autosize>
                     ) : (
                        <Center style={{ flex: 1, minHeight: 180, flexDirection: "column", gap: "12px", background: "var(--mantine-color-gray-0)", borderRadius: "12px" }}>
                          <IconBook size={32} color="var(--mantine-color-gray-4)" stroke={1.5} />
                          <Text c="dimmed" size="xs" ta="center" fw={500} maw={200}>
                            Anda belum menugaskan mata kuliah apapun pada periode akademik ini.
                          </Text>
                        </Center>
                     )}
                   </Box>
                </Paper>
             </Grid.Col>
          </Grid>

          {/* Logout Section */}
          <Paper p="xl" radius="lg" withBorder shadow="xs" style={{ backgroundColor: "rgba(255, 255, 255, 0.5)" }}>
             <Group justify="space-between" wrap="nowrap">
                <Box>
                   <Text fw={700} size="lg">Keluar dari Portal Dosen</Text>
                   <Text size="sm" c="dimmed">Pastikan sesi Anda aman sebelum meninggalkan perangkat.</Text>
                </Box>
                <Button 
                  color="red" 
                  variant="light" 
                  size="md" 
                  radius="md" 
                  leftSection={<IconLogout size={18} />}
                  onClick={handleLogout}
                  style={{ transition: "all 0.2s ease" }}
                  styles={{
                    root: {
                      "&:hover": {
                        backgroundColor: "var(--mantine-color-red-6)",
                        color: "white"
                      }
                    }
                  }}
                >
                  Logout
                </Button>
             </Group>
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}

