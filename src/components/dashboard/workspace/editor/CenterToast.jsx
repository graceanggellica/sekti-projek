"use client";

import { Box, Paper, Text } from "@mantine/core";

export function CenterToast({ kind = "success", message = "", open }) {
  if (!open) return null;
  return (
    <Box
      style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        zIndex: 3000,
        pointerEvents: "none",
      }}
    >
      <Paper
        shadow="lg"
        withBorder
        p="sm"
        style={{
          minWidth: 260,
          textAlign: "center",
          background: kind === "success" ? "#e6fcf5" : "#fff5f5",
          borderColor: kind === "success" ? "#20c997" : "#fa5252",
        }}
      >
        <Text size="sm" fw={600} c={kind === "success" ? "teal" : "red"}>
          {message}
        </Text>
      </Paper>
    </Box>
  );
}
