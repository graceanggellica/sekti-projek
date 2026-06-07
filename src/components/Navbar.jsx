// Navbar.jsx
"use client";
import { Group, Button, Avatar, Text, Container, Burger, Drawer, Stack, Box } from "@mantine/core";
import { IconBook, IconCode, IconSchool, IconTrophy, IconCalculator } from "@tabler/icons-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useUser } from "../hooks/useUser";
import { useXapiTracking } from "@/hooks/useXapiTracking";
import { enforceRatingGuard } from "@/lib/ratingGuard";
import GlobalLeaderboard from "./GlobalLeaderboard";

export default function Navbar({ initialUser = null }) {
  const pathname = usePathname();
  const [activeButton, setActiveButton] = useState("");
  const [isProfileHover, setIsProfileHover] = useState(false);
  const [opened, { toggle: toggleDrawer, close: closeDrawer }] = useDisclosure(false);
  const router = useRouter();
  const { user } = useUser();
  const { trackInteraction, trackFocus } = useXapiTracking();

  const u = user || initialUser;
  const displayName = (u?.full_name || u?.name || u?.user_metadata?.name || "").trim() || (u?.email ? String(u.email).split("@")[0] : "");
  const initial = displayName ? displayName.charAt(0).toUpperCase() : undefined;

  useEffect(() => {
    const dashboardPath = "/auth/dashboard";
    if (pathname?.startsWith(dashboardPath + "/course")) {
      setActiveButton("course");
    } else if (pathname?.startsWith(dashboardPath + "/workspace")) {
      setActiveButton("workspace");
    } else if (pathname?.startsWith(dashboardPath + "/quiz")) {
      setActiveButton("quiz");
    } else {
      setActiveButton("");
    }
  }, [pathname]);

  useEffect(() => {
    try {
      router.prefetch?.("/auth/dashboard/course");
      router.prefetch?.("/auth/dashboard/workspace");
      router.prefetch?.("/auth/dashboard/quiz");
    } catch { }
  }, [router]);

  const profileHref = u?.role === "dosen" ? "/profile/dosen" : "/profile/mahasiswa";

  // --- PERUBAHAN xAPI ---
  // Kita siapkan URL halaman saat ini untuk dijadikan konteks
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <Box
      style={{
        background: "#ffffff",
        borderBottom: "1px solid rgba(0, 0, 0, 0.07)",
        boxShadow: "0 2px 12px rgba(0, 0, 0, 0.05)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      <Container size="xl" py="xs">
        <Group justify="space-between" wrap="nowrap" gap="md ">
          {/* ELEMEN KIRI: Logo */}
          <Link
            href={u?.role === "dosen" ? "/auth/dosen-dashboard" : "/auth/dashboard"}
            style={{ textDecoration: "none", color: "inherit" }}
            onClick={(event) => {
              if (enforceRatingGuard("navigasi via logo")) {
                event.preventDefault();
                event.stopPropagation();
                return;
              }
              trackInteraction("navbar#logo", "Klik Logo Navigasi Utama", currentPageUrl);
            }}
          >
            <Image src="/logo/logosekti1.png" alt="SEKTI logo" width={160} height={48} priority style={{ cursor: "pointer", height: "auto", filter: "brightness(1.1) saturate(1.2)" }} />
          </Link>

          {/* ELEMEN KANAN: Semua item navigasi */}
          <Group>
            {/* Desktop nav */}
            <Group wrap="nowrap" gap="xs" visibleFrom="sm">
              {u?.role !== "dosen" && (
                <>
                  <Button
                    variant={activeButton === "course" ? "filled" : "subtle"}
                    color={activeButton === "course" ? "blue" : undefined}
                    leftSection={<IconBook size={16} />}
                    component={Link}
                    href="/auth/dashboard/course"
                    prefetch
                    onClick={(event) => {
                      if (enforceRatingGuard("navigasi ke Course")) {
                        event.preventDefault();
                        event.stopPropagation();
                        return;
                      }
                      trackInteraction("navbar#course-button-desktop", "Klik Tombol Navigasi Course (Desktop)", currentPageUrl);
                    }}
                  >
                    Course
                  </Button>

                  <Button
                    variant={activeButton === "workspace" ? "filled" : "subtle"}
                    color={activeButton === "workspace" ? "blue" : undefined}
                    leftSection={<IconCode size={16} />}
                    component={Link}
                    href="/auth/dashboard/workspace"
                    prefetch
                    onClick={(event) => {
                      if (enforceRatingGuard("navigasi ke Workspace")) {
                        event.preventDefault();
                        event.stopPropagation();
                        return;
                      }
                      trackInteraction("navbar#workspace-button-desktop", "Klik Tombol Navigasi Workspace (Desktop)", currentPageUrl);
                    }}
                  >
                    Workspace
                  </Button>

                  <Button
                    variant={activeButton === "quiz" ? "filled" : "subtle"}
                    color={activeButton === "quiz" ? "blue" : undefined}
                    leftSection={<IconSchool size={16} />}
                    component={Link}
                    href="/auth/dashboard/quiz"
                    prefetch
                    onClick={(event) => {
                      if (enforceRatingGuard("navigasi ke Quiz")) {
                        event.preventDefault();
                        event.stopPropagation();
                        return;
                      }
                      trackInteraction("navbar#quiz-button-desktop", "Klik Tombol Navigasi Quiz (Desktop)", currentPageUrl);
                    }}
                  >
                    Quiz
                  </Button>

                </>
              )}

              {/* Leaderboard Button & Profile (desktop) */}
              <GlobalLeaderboard />

              <Link
                href={profileHref}
                style={{ textDecoration: "none", color: "inherit" }}
                onClick={(event) => {
                  if (enforceRatingGuard("membuka profil")) {
                    event.preventDefault();
                    event.stopPropagation();
                    return;
                  }
                  trackInteraction("navbar#profile-area-desktop", "Klik Area Profil (Desktop)", currentPageUrl);
                }}
              >
                <Group
                  onMouseEnter={() => {
                    setIsProfileHover(true);
                    trackFocus("navbar#profile-area-desktop", "Hover Area Profil (Desktop)", currentPageUrl);
                  }}
                  onMouseLeave={() => setIsProfileHover(false)}
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    padding: "6px 16px",
                    borderRadius: 20,
                    transition: "all 250ms cubic-bezier(0.4, 0, 0.2, 1)",
                    backgroundColor: isProfileHover ? "var(--mantine-color-blue-0)" : "#f8f9fa",
                    border: isProfileHover ? "1px solid var(--mantine-color-blue-3)" : "1px solid var(--mantine-color-gray-2)",
                    boxShadow: isProfileHover ? "0 4px 15px rgba(76, 110, 245, 0.15)" : "none",
                  }}
                >


                  <Avatar radius="xl" color={"blue.6"} src={user?.avatarDataUrl || undefined} size={30} style={{ border: "2px solid white", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                    {!user?.avatarDataUrl && initial ? initial : null}
                  </Avatar>
                  {displayName ? (
                    <Text ml="xs" c={isProfileHover ? "blue.8" : "gray.9"} fw={800} size="sm">
                      {displayName}
                    </Text>
                  ) : null}
                </Group>
              </Link>
            </Group>

            {/* Mobile nav: burger + compact avatar */}
            <Group wrap="nowrap" hiddenFrom="sm" gap="sm">
              <Link
                href={profileHref}
                style={{ textDecoration: "none", color: "inherit" }}
                onClick={(event) => {
                  if (enforceRatingGuard("membuka profil")) {
                    event.preventDefault();
                    event.stopPropagation();
                    return;
                  }
                  trackInteraction("navbar#profile-avatar-mobile", "Klik Avatar Profil (Mobile)", currentPageUrl);
                }}
              >
                <Group gap={8} p={4} pr={10} style={{ background: "#f8f9fa", borderRadius: 20, border: "1px solid var(--mantine-color-gray-2)" }}>
                  <Avatar radius="xl" size="sm" color="blue.6" src={u?.avatarDataUrl || undefined} style={{ border: "1.5px solid white", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
                    {!u?.avatarDataUrl && initial ? initial : null}
                  </Avatar>

                </Group>
              </Link>

              <Burger
                opened={opened}
                onClick={() => {
                  trackInteraction("navbar#burger-menu-mobile", "Buka Menu Mobile", currentPageUrl);
                  toggleDrawer();
                }}
                aria-label="Toggle navigation"
                color="blue.6"
              />
              <Drawer opened={opened} onClose={closeDrawer} position="right" title="Menu" overlayProps={{ opacity: 0.2 }}>
                <Stack gap="sm">
                  {u?.role !== "dosen" && (
                    <>
                      <Button
                        variant={activeButton === "course" ? "filled" : "light"}
                        color={activeButton === "course" ? "blue" : "gray"}
                        leftSection={<IconBook size={16} />}
                        component={Link}
                        href="/auth/dashboard/course"
                        onClick={(event) => {
                          if (enforceRatingGuard("navigasi ke Course")) {
                            event.preventDefault();
                            event.stopPropagation();
                            return;
                          }
                          trackInteraction("navbar#course-button-mobile", "Klik Tombol Navigasi Course (Mobile)", currentPageUrl);
                          closeDrawer();
                        }}
                      >
                        Course
                      </Button>

                      <Button
                        variant={activeButton === "workspace" ? "filled" : "light"}
                        color={activeButton === "workspace" ? "blue" : "gray"}
                        leftSection={<IconCode size={16} />}
                        component={Link}
                        href="/auth/dashboard/workspace"
                        onClick={(event) => {
                          if (enforceRatingGuard("navigasi ke Workspace")) {
                            event.preventDefault();
                            event.stopPropagation();
                            return;
                          }
                          trackInteraction("navbar#workspace-button-mobile", "Klik Tombol Navigasi Workspace (Mobile)", currentPageUrl);
                          closeDrawer();
                        }}
                      >
                        Workspace
                      </Button>

                      <Button
                        variant={activeButton === "quiz" ? "filled" : "light"}
                        color={activeButton === "quiz" ? "blue" : "gray"}
                        leftSection={<IconSchool size={16} />}
                        component={Link}
                        href="/auth/dashboard/quiz"
                        onClick={(event) => {
                          if (enforceRatingGuard("navigasi ke Quiz")) {
                            event.preventDefault();
                            event.stopPropagation();
                            return;
                          }
                          trackInteraction("navbar#quiz-button-mobile", "Klik Tombol Navigasi Quiz (Mobile)", currentPageUrl);
                          closeDrawer();
                        }}
                      >
                        Quiz
                      </Button>

                    </>
                  )}

                  <Box pt="sm">
                    <Button
                      fullWidth
                      variant="subtle"
                      component={Link}
                      href={profileHref}
                      onClick={(event) => {
                        if (enforceRatingGuard("membuka profil")) {
                          event.preventDefault();
                          event.stopPropagation();
                          return;
                        }
                        trackInteraction("navbar#profile-link-mobile", "Klik Link Profil (Mobile Drawer)", currentPageUrl);
                        closeDrawer();
                      }}
                    >
                      {displayName || "Profile"}
                    </Button>
                  </Box>
                </Stack>
              </Drawer>
            </Group>
          </Group>
        </Group>
      </Container>
    </Box>
  );
}
