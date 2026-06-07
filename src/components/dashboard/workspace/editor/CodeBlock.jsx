"use client";

import { Box, Button, Code, Group, ScrollArea, Text } from "@mantine/core";
import { IconCopy, IconDownload } from "@tabler/icons-react";

export function CodeBlock({ language, code }) {
  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${language}_code_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Box mb="md" style={{ backgroundColor: "#2d2d2d", borderRadius: "8px", overflow: "hidden" }}>
      <Group justify="space-between" bg="#1e1e1e" px="md" py="xs">
        <Text size="sm" c="gray.5">
          {language || "code"}
        </Text>
        <Group gap="xs">
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            onClick={() => navigator.clipboard.writeText(code)}
            leftSection={<IconCopy size={14} />}
          >
            Copy
          </Button>
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            onClick={handleDownload}
            leftSection={<IconDownload size={14} />}
          >
            Download
          </Button>
        </Group>
      </Group>
      <ScrollArea>
        <Code
          block
          p="md"
          style={{
            color: "#d4d4d4",
            backgroundColor: "transparent",
            fontFamily: "monospace",
            whiteSpace: "pre-wrap",
          }}
        >
          {code}
        </Code>
      </ScrollArea>
    </Box>
  );
}
