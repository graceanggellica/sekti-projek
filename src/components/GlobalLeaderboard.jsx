"use client";

import { Button } from "@mantine/core";
import { IconTrophy } from "@tabler/icons-react";
import Link from "next/link";

// ─── FEATURE FLAG ───────────────────────────────────────────────
// Set ke `true` untuk menampilkan kembali fitur Leaderboard di navbar
const ENABLE_GAMIFICATION = false;
// ────────────────────────────────────────────────────────────────

export default function GlobalLeaderboard() {
  if (!ENABLE_GAMIFICATION) return null;

  return (
    <Button
      component={Link}
      href="/auth/dashboard/leaderboard"
      variant="subtle"
      leftSection={<IconTrophy size={16} />}
      radius="sm"
      color="blue"
      style={{ fontWeight: 600 }}
    >
      Leaderboard
    </Button>
  );
}
