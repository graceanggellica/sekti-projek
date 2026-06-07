"use client";

import { ActionIcon, Alert, Badge, Box, Button, Divider, Group, Loader, Paper, ScrollArea, Text, Textarea, Title } from "@mantine/core";
import { IconRobot, IconStar, IconX } from "@tabler/icons-react";

import { ConversationRenderer } from "./ConversationRenderer";
import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";

export function MobileAiDrawer() {
  const {
    aiPanelOpen,
    setAiPanelOpen,
    chatTitle,
    conversation,
    handleRatingSubmitted,
    aiInstruction,
    setAiInstruction,
    aiError,
    isAiLoading,
    getAiAssistance,
    blockAiTextareaCopyPaste,
    pendingRatingId,
  } = useWorkspaceEditorContext();

  return (
    <>
      <Box
        onClick={() => setAiPanelOpen((v) => !v)}
        style={{
          position: "fixed",
          right: aiPanelOpen ? "85vw" : 6,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 2001,
          cursor: "pointer",
          userSelect: "none",
          transition: "right 200ms ease",
        }}
        aria-label="Toggle AI Feedback"
        title="AI Feedback"
      >
        <Paper
          shadow="sm"
          withBorder
          p="xs"
          style={{
            writingMode: "vertical-rl",
            textOrientation: "mixed",
            borderRadius: 12,
            background: "white",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Badge variant="light" radius="sm" size="xs" style={{ marginBottom: 6 }}>
            AI
          </Badge>
          <Text size="xs" fw={600} c="dimmed" style={{ letterSpacing: 1 }}>
            FEEDBACK
          </Text>
        </Paper>
      </Box>

      <Box
        role="dialog"
        aria-label="AI Feedback Panel"
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          height: "100vh",
          width: "85vw",
          maxWidth: 460,
          backgroundColor: "#f8f9fa",
          borderLeft: "1px solid #e9ecef",
          zIndex: 2000,
          transform: aiPanelOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 200ms ease",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Group justify="space-between" p="md" pb={0} mb="sm" wrap="nowrap">
          <Box>
            <Title order={4}>AI Feedback</Title>
            <Text size="xs" c="dimmed" truncate>
              {chatTitle}
            </Text>
          </Box>
          <Group gap="xs" wrap="nowrap">
            <ActionIcon variant="subtle" onClick={() => setAiPanelOpen(false)} title="Hide">
              <IconX size={16} />
            </ActionIcon>
          </Group>
        </Group>
        <Divider />
        <ScrollArea style={{ flex: 1, minHeight: 0 }} p="md">
          <ConversationRenderer conversation={conversation} onRatingComplete={handleRatingSubmitted} />
        </ScrollArea>
        <Divider mt="auto" mb="md" />
        <div style={{ padding: "0 16px 16px", flexShrink: 0 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              getAiAssistance();
            }}
          >
            <Textarea
              placeholder="Ask AI for help with your code..."
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              minRows={3}
              autosize
              mb="md"
              required
              disabled={!!pendingRatingId}
              onPaste={(e) => blockAiTextareaCopyPaste(e, "paste")}
              onCopy={(e) => blockAiTextareaCopyPaste(e, "copy")}
              onKeyDown={(e) => {
                const isMod = e.ctrlKey || e.metaKey;
                const k = (e.key || "").toLowerCase();
                if (isMod && (k === "v" || k === "c")) {
                  blockAiTextareaCopyPaste(e, k === "v" ? "paste" : "copy");
                }
              }}
            />

            {aiError && (
              <Alert color="red" mb="md">
                {aiError}
              </Alert>
            )}
            <Button
              type="submit"
              fullWidth
              leftSection={isAiLoading ? <Loader size="sm" /> : <IconRobot size={16} />}
              disabled={isAiLoading || !!pendingRatingId}
            >
              {isAiLoading ? "Getting AI assistance..." : "Get Assistance"}
            </Button>
          </form>
        </div>
      </Box>
    </>
  );
}
