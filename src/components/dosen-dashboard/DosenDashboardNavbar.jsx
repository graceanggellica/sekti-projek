"use client";

import { useState, useMemo, useCallback } from "react";
import { Avatar, Button, Group, Modal, Paper, Text, Burger, Box, ActionIcon, Menu } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import Link from "next/link";
import { IconLogout, IconChevronDown, IconUserCircle } from "@tabler/icons-react";

const DosenDashboardNavbar = ({ onMobileNavOpen }) => {
  const { user } = useUser();
  const isMobile = useMediaQuery("(max-width: 992px)");
  const router = useRouter();

  const displayName = useMemo(() => {
    if (!user) return "Pengguna";
    return user.full_name || user.name || user.email || "Pengguna";
  }, [user]);

  const firstName = useMemo(() => {
    return displayName.split(" ")[0] || "Pengguna";
  }, [displayName]);

  const initials = useMemo(() => {
    const source = displayName?.trim();
    if (!source) return "?";
    const parts = source.split(/\s+/).slice(0, 2);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return parts
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  }, [displayName]);

  return (
    <>
      <Paper
        component="header"
        px={isMobile ? "md" : "xl"}
        py="sm"
        style={{
          background: "#ffffff",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(0, 0, 0, 0.07)",
          borderRadius: 0,
          boxShadow: "0 2px 12px rgba(0, 0, 0, 0.05)",
          position: "sticky",
          top: 0,
          zIndex: 100,
          marginBottom: 0,
        }}
      >
        <Group justify="space-between" align="center" wrap="nowrap">
          {/* Left Section */}
          <Group gap="lg" style={{ flex: 1, minWidth: 0 }}>
            {isMobile && <Burger opened={false} onClick={onMobileNavOpen} size="sm" color="teal" />}

            {!isMobile && (
              <Box>
                <Text
                  c="dark.8"
                  fw={700}
                  size="lg"
                  style={{
                    letterSpacing: "-0.01em",
                    background: "linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    lineHeight: 1.2,
                  }}
                >
                  Selamat Datang, {firstName}! 👋
                </Text>
                <Text size="xs" c="dimmed" style={{ lineHeight: 1 }}>
                  Dashboard {user?.role === "admin" ? "Admin" : "Dosen"}
                </Text>
              </Box>
            )}
          </Group>

          {/* Right Section - User Menu */}
          <Group gap="xs" wrap="nowrap">
            {isMobile ? (
              // Mobile: Link to profile
              <Group
                component={Link}
                href="/profile/dosen"
                gap="xs"
                px="sm"
                py={4}
                style={{
                  background: "linear-gradient(135deg, rgba(13, 184, 166, 0.08) 0%, rgba(20, 184, 166, 0.04) 100%)",
                  border: "1.5px solid rgba(13, 184, 166, 0.15)",
                  borderRadius: "999px",
                  cursor: "pointer",
                  textDecoration: "none",
                }}
              >
                <Avatar
                  radius="xl"
                  size={28}
                  color="teal"
                  styles={{
                    root: {
                      border: "1.5px solid rgba(13, 184, 166, 0.2)",
                    },
                  }}
                >
                  {initials}
                </Avatar>
              </Group>
            ) : (
              // Desktop: Full version (hanya profile Link)
              <Group
                component={Link}
                href="/profile/dosen"
                gap="sm"
                px="md"
                py={6}
                style={{
                  background: "linear-gradient(135deg, rgba(13, 184, 166, 0.08) 0%, rgba(20, 184, 166, 0.04) 100%)",
                  border: "1.5px solid rgba(13, 184, 166, 0.15)",
                  borderRadius: "999px",
                  cursor: "pointer",
                  textDecoration: "none",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "linear-gradient(135deg, rgba(13, 184, 166, 0.12) 0%, rgba(20, 184, 166, 0.08) 100%)";
                  e.currentTarget.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "linear-gradient(135deg, rgba(13, 184, 166, 0.08) 0%, rgba(20, 184, 166, 0.04) 100%)";
                  e.currentTarget.style.transform = "translateY(0)";
                }}
              >
                <Avatar
                  radius="xl"
                  size={32}
                  color="teal"
                  styles={{
                    root: {
                      border: "1.5px solid rgba(13, 184, 166, 0.2)",
                    },
                  }}
                >
                  {initials}
                </Avatar>

                <Box style={{ minWidth: 0 }}>
                  <Text
                    size="xs"
                    fw={600}
                    c="dark.7"
                    truncate
                    style={{
                      maxWidth: "150px",
                      lineHeight: 1.1,
                    }}
                  >
                    {displayName}
                  </Text>
                  <Text size="10px" c="teal.6" fw={500} style={{ lineHeight: 1 }}>
                    {user?.role === "admin" ? "Admin" : "Dosen"}
                  </Text>
                </Box>
              </Group>
            )}
          </Group>
        </Group>
      </Paper>
    </>
  );
};

export default DosenDashboardNavbar;
