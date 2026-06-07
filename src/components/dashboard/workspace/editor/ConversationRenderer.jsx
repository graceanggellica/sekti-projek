"use client";

import { Divider, Paper, Stack, Text, Title } from "@mantine/core";
import { IconCode } from "@tabler/icons-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { CodeBlock } from "./CodeBlock";
import { FeedbackRater } from "./FeedbackRater";

export function ConversationRenderer({ conversation, onRatingComplete }) {
  if (!conversation || conversation.length === 0) {
    return (
      <Paper p="md" bg="gray.1" style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stack align="center" gap="sm">
          <IconCode size={48} stroke={1.5} color="lightgray" />
          <Title order={5} ta="center">
            AI Feedback Siap Membantu
          </Title>
        </Stack>
      </Paper>
    );
  }

  const Markdown = ({ children }) => (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => (
          <Title order={2} mt="sm" mb="xs">
            {children}
          </Title>
        ),
        h2: ({ children }) => (
          <Title order={3} mt="sm" mb="xs">
            {children}
          </Title>
        ),
        h3: ({ children }) => (
          <Title order={4} mt="sm" mb="xs">
            {children}
          </Title>
        ),
        h4: ({ children }) => (
          <Title order={5} mt="sm" mb="xs">
            {children}
          </Title>
        ),
        h5: ({ children }) => (
          <Title order={6} mt="sm" mb="xs">
            {children}
          </Title>
        ),
        code: ({ inline, className, children, ...props }) => {
          const match = /language-(\w+)/.exec(className || "");
          const raw = String(children).trim();
          if (!inline && match) {
            const language = match[1];
            return <CodeBlock language={language} code={raw} />;
          }
          return (
            <Text component="code" bg="gray.1" px={6} py={2} style={{ borderRadius: 4, fontSize: 12 }} {...props}>
              {children}
            </Text>
          );
        },
      }}
    >
      {children}
    </ReactMarkdown>
  );

  return (
    <Stack gap="lg">
      {conversation.map((entry, index) => {
        if (entry.role === "user") {
          return (
            <Paper
              key={index}
              p="sm"
              withBorder
              shadow="xs"
              radius="md"
              style={{ alignSelf: "flex-end", maxWidth: "85%", background: "#e0f2ff" }}
            >
              <Markdown>{entry.content}</Markdown>
            </Paper>
          );
        }

        if (entry.role === "assistant") {
          return (
            <Stack key={index} gap="sm" style={{ alignSelf: "flex-start", width: "100%" }}>
              <Markdown>{entry.content}</Markdown>
              {(entry.type === "automated_feedback" || entry.type === "ai_assist") && (
                <>
                  <Divider my="md" />
                  <FeedbackRater
                    feedbackId={entry.type === "automated_feedback" ? entry.id : undefined}
                    assistId={entry.type === "ai_assist" ? entry.id : undefined}
                    initialRating={entry.rating}
                    onComplete={onRatingComplete}
                    type={entry.type === "automated_feedback" ? "feedback" : "assist"}
                  />
                </>
              )}
            </Stack>
          );
        }

        return null;
      })}
    </Stack>
  );
}
