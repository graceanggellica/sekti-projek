"use client";

import { Button } from "@mantine/core";
import { IconTrophy } from "@tabler/icons-react";
import Link from "next/link";

export default function GlobalLeaderboard() {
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
