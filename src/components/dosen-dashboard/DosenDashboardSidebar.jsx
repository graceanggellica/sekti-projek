"use client";

import Link from "next/link"; // Import Link dari Next.js
import { usePathname } from "next/navigation"; // Import hook untuk mendapatkan path saat ini
import { ActionIcon, Center, Group, Paper, Stack, Text, ThemeIcon, Tooltip } from "@mantine/core";
import { useEffect, useState } from "react";
import { IconPresentationAnalytics, IconBook2, IconChecklist, IconCode, IconBuildingCommunity, IconLayoutSidebarLeftCollapse, IconLayoutSidebarRightCollapse } from "@tabler/icons-react";
import Image from "next/image"; // Import Image dari Next.js

// Menambahkan properti 'href' ke setiap item
const navItems = [
  { label: "Analytics", description: "Analisis & laporan", icon: IconPresentationAnalytics, href: "/auth/dosen-dashboard", color: "cyan" },
  { label: "Report", description: "Materi kelas & modul", icon: IconBook2, href: "/auth/dosen-dashboard/report", color: "blue" },
  { label: "Course", description: "Latihan dan evaluasi", icon: IconChecklist, href: "/auth/dosen-dashboard/course", color: "indigo" },
  { label: "Workspace", description: "Tugas praktek coding", icon: IconCode, href: "/auth/dosen-dashboard/workspace", color: "violet" },
  { label: "Institusi", description: "Institusi & Grup", icon: IconBuildingCommunity, href: "/auth/dosen-dashboard/institusi", color: "orange" },
];

const DosenDashboardSidebar = ({ isCollapsed, onToggle, isMobile }) => {
  const pathname = usePathname(); // Mendapatkan path URL saat ini

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <Paper
      shadow={isMobile ? "none" : "md"}
      p="md"
      style={{
        height: "100vh",
        background: "#FFFFFF",
        borderRight: isMobile ? "none" : "1px solid #E9ECEF",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Stack gap="xl" style={{ flex: 1 }}>
        {/* Logo */}
        <Group gap="xs" p="xs" justify={isCollapsed ? "center" : "flex-start"} style={{ minHeight: 60 }}>
          {isCollapsed ? (
            <Image
              src="/logo/sektibaru.png"
              alt="SEKTI icon"
              width={40}
              height={40}
              style={{ objectFit: "contain" }}
            />
          ) : (
            <Image
              src="/logo/logosekti1.png"
              alt="SEKTI logo"
              width={200}
              height={60}
              style={{ objectFit: "contain", filter: "brightness(1.1) saturate(1.2)" }}
              priority
            />
          )}
        </Group>

        {/* Navigasi */}
        <Stack gap="sm" mt="md">
          {navItems.map((item) => {
            const { label, description, icon: Icon, href, color } = item;
            const active = href === "/auth/dosen-dashboard" ? pathname === href : pathname?.startsWith(href);

            return (
              <Link href={href} key={label} style={{ textDecoration: "none" }}>
                <Tooltip label={label} position="right" withArrow disabled={!isCollapsed}>
                  <Group
                    p="md"
                    wrap="nowrap"
                    justify={isCollapsed ? "center" : "flex-start"}
                    style={(theme) => ({
                      borderRadius: theme.radius.md,
                      background: active ? theme.colors.teal[0] : "transparent",
                      borderLeft: active ? `3px solid ${theme.colors.teal[6]}` : "3px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      "&:hover": {
                        backgroundColor: theme.colors.teal[0],
                      },
                    })}
                  >
                    <ThemeIcon
                      variant={active ? "filled" : "light"}
                      color={active ? "teal" : color}
                      radius="md"
                      size="lg"
                    >
                      <Icon size={20} stroke={1.8} />
                    </ThemeIcon>
                    {!isCollapsed && (
                      <Stack gap={0}>
                        <Text fw={600} size="sm" c={active ? "teal.8" : "dark.5"}>
                          {label}
                        </Text>
                        <Text size="xs" c={active ? "teal.7" : "dark.4"}>
                          {description}
                        </Text>
                      </Stack>
                    )}
                  </Group>
                </Tooltip>
              </Link>
            );
          })}
        </Stack>
      </Stack>

      {/* Bagian Bawah: Tombol Toggle */}
      {!isMobile && (
        <Center>
          <ActionIcon onClick={onToggle} variant="light" color="gray" size="lg">
            {isCollapsed ? <IconLayoutSidebarRightCollapse size={18} /> : <IconLayoutSidebarLeftCollapse size={18} />}
          </ActionIcon>
        </Center>
      )}
    </Paper>
  );
};

export default DosenDashboardSidebar;
