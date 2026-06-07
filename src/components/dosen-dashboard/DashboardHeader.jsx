"use client";

import { ActionIcon, Avatar, Badge, Button, Group, Input, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconBell, IconBook2, IconChecklist, IconCode, IconSearch, IconSettings } from "@tabler/icons-react";

const navItems = [
  { label: "Materials", icon: IconBook2, active: true },
  { label: "Quiz", icon: IconChecklist },
  { label: "Coding Task", icon: IconCode },
];

const user = {
  name: "Muhammad Afrizale",
  role: "Dosen",
};

const DashboardHeader = () => {
  return (
    <Paper
      component="header"
      radius="2xl" // Radius lebih besar untuk kesan modern
      px="lg"
      py="sm"
      shadow="lg"
      style={{
        background: "rgba(255, 255, 255, 0.5)",
        border: "1px solid rgba(255, 255, 255, 0.3)",
        backdropFilter: "blur(18px)",
        position: "sticky",
        top: 24,
        zIndex: 10,
      }}
    >
      <Group justify="space-between" align="center" wrap="nowrap">
        {/* Sisi Kiri: Logo & Navigasi */}
        <Group gap="lg">
          <Group gap="xs">
            <ThemeIcon radius="xl" size={40} variant="gradient" gradient={{ from: "teal", to: "cyan" }}>
              <Text fw={700} size="lg">
                S
              </Text>
            </ThemeIcon>
            <Text fw={800} size="xl" c="teal.8">
              SEKTI
            </Text>
          </Group>
          <Group gap="sm">
            {navItems.map(({ label, icon: Icon, active }) => (
              <Button key={label} variant={active ? "light" : "subtle"} color="teal" radius="xl" leftSection={<Icon size={16} stroke={1.8} />}>
                {label}
              </Button>
            ))}
          </Group>
        </Group>

        {/* Sisi Kanan: Search, Aksi & Profil */}
        <Group gap="md" wrap="nowrap">
          <Input radius="xl" placeholder="Cari materi..." leftSection={<IconSearch size={18} stroke={1.5} />} styles={{ input: { background: "rgba(255, 255, 255, 0.7)", borderColor: "rgba(0,0,0,0.05)" } }} />
          <ActionIcon variant="transparent" radius="xl" size="lg" color="dark.4">
            <IconSettings size={20} stroke={1.5} />
          </ActionIcon>
          <ActionIcon variant="transparent" radius="xl" size="lg" color="dark.4">
            <IconBell size={20} stroke={1.5} />
          </ActionIcon>
          <Group gap="sm">
            <Avatar radius="xl" size={40} color="teal">
              MA
            </Avatar>
            <div>
              <Text size="sm" fw={600} c="dark.6">
                {user.name}
              </Text>
              <Badge variant="light" color="teal" radius="sm" size="xs">
                {user.role}
              </Badge>
            </div>
          </Group>
        </Group>
      </Group>
    </Paper>
  );
};

export default DashboardHeader;
