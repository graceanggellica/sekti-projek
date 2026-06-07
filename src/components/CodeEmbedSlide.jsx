// components/CodeEmbedSlide.jsx
"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Alert, Badge, Box, Button, Card, Group, Loader, Stack, Text, Tooltip } from "@mantine/core";
import { CodeHighlight } from "@mantine/code-highlight";
import { notifications } from "@mantine/notifications";
import { IconCodeOff, IconDownload, IconRefresh, IconTextWrap, IconClipboard } from "@tabler/icons-react";

/**
 * Modern, responsive redesign of CodeEmbedSlide
 * + Light-mode left aligned
 * + Custom gutter with line numbers (tight to code)
 * + Remove right shadow & hidden "Expand code"
 */
export default function CodeEmbedSlide({ payload, height = "80vh" }) {
  const { workspaceId, filePath } = payload || {};

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [workspaceTitle, setWorkspaceTitle] = useState("");
  const [wrap, setWrap] = useState(false);

  const containerRef = useRef(null);

  const language = useMemo(() => mapExtToLanguage(filePath), [filePath]);
  const lineCount = useMemo(() => (code ? code.split("\n").length : 1), [code]);

  const fetchCode = useCallback(
    async (signal) => {
      if (!workspaceId || !filePath) {
        setError("Informasi workspace atau file tidak lengkap.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/workspaces/${workspaceId}`, { signal });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || `Gagal memuat data workspace (status ${res.status}).`);
        }
        const data = await res.json();

        setWorkspaceTitle(data?.workspace?.title ?? "");

        const raw = data?.workspace?.code_content;
        let parsed = {};
        if (typeof raw === "string") {
          try {
            parsed = JSON.parse(raw);
          } catch (e) {
            throw new Error("Format code_content tidak valid (bukan JSON).");
          }
        } else if (typeof raw === "object" && raw !== null) {
          parsed = raw;
        }

        const fileContent = parsed?.files?.[filePath];
        if (typeof fileContent === "undefined") {
          throw new Error(`File '${filePath}' tidak ditemukan di dalam workspace.`);
        }

        setCode(String(fileContent));
      } catch (err) {
        if (err?.name !== "AbortError") setError(err?.message || "Terjadi kesalahan tak terduga.");
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, filePath]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchCode(controller.signal);
    return () => controller.abort();
  }, [fetchCode]);

  // (expand code) button — hidden via CSS rules in <style jsx> below

  // Actions
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code || "");
      notifications.show({ color: "teal", message: "Kode disalin ke clipboard" });
    } catch {
      notifications.show({ color: "red", message: "Gagal menyalin kode" });
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code || ""], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filePath?.split("/").pop() || "snippet.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
  };

  // unified typography for perfect alignment
  const monoFont = "'JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Consolas', monospace";
  const fontSize = 14; // px
  const linePx = 24; // px

  const codeStyles = useMemo(
    () => ({
      root: {
        height: "100%",
        boxShadow: "none", // remove any internal shadow
      },
      code: {
        fontSize: `${fontSize}px`,
        whiteSpace: wrap ? "pre-wrap" : "pre",
        wordBreak: wrap ? "break-word" : "normal",
        overflowWrap: wrap ? "anywhere" : "normal",
        lineHeight: `${linePx}px`,
        fontFamily: monoFont,
        paddingLeft: 8, // tight to gutter
        textAlign: "left",
      },
      pre: {
        padding: "24px 16px",
        margin: 0,
        overflow: "visible", // parent scrolls, not internal
      },
    }),
    [wrap]
  );

  // Loading UI
  if (loading) {
    return (
      <Box h={height} style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", padding: 16 }}>
        <Group gap="sm" align="center">
          <Loader color="teal" size="sm" />
          <Text c="dimmed" size="sm">
            Loading code...
          </Text>
        </Group>
      </Box>
    );
  }

  // Error UI
  if (error) {
    return (
      <Box h={height} p="md" style={{ display: "flex", alignItems: "flex-start", justifyContent: "flex-start" }}>
        <Stack gap="sm">
          <Alert color="red" title="Gagal Memuat Kode" icon={<IconCodeOff />}>
            {error}
          </Alert>
          <Button leftSection={<IconRefresh size={16} />} onClick={() => fetchCode()}>
            Coba lagi
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Card withBorder radius="xl" p="sm" style={{ height }}>
      <style jsx>{`
        /* remove ScrollArea gradient/shadows from Mantine inside this viewer */
        .code-view :global(.mantine-ScrollArea-root),
        .code-view :global(.mantine-ScrollArea-viewport) {
          overflow: visible !important;
          -webkit-mask-image: none !important;
          mask-image: none !important;
        }
        .code-view :global([data-shadow]),
        .code-view :global(.mantine-ScrollArea-corner) {
          display: none !important;
        }
        .code-view :global(.mantine-CodeHighlight-expand) {
          display: none !important;
        }
      `}</style>

      <Stack gap="sm" h="100%">
        {/* Toolbar */}
        <Group justify="space-between" p="xs">
          <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
            <Text fw={600} truncate>
              {workspaceTitle || "Workspace"}
            </Text>
            {filePath && (
              <Text size="sm" c="dimmed" truncate title={filePath}>
                • {filePath}
              </Text>
            )}
            <Badge variant="light">{language || "plaintext"}</Badge>
          </Group>
          <Group gap="xs">
            <Tooltip label={wrap ? "Matikan wrap" : "Aktifkan wrap"}>
              <Button variant="subtle" size="compact-sm" onClick={() => setWrap((v) => !v)} leftSection={<IconTextWrap size={16} />}>
                Wrap
              </Button>
            </Tooltip>
            {/* <Tooltip label="Salin kode">
              <Button variant="subtle" size="compact-sm" onClick={handleCopy} leftSection={<IconClipboard size={16} />}>
                Copy
              </Button>
            </Tooltip>
            <Tooltip label="Unduh file">
              <Button variant="light" size="compact-sm" onClick={handleDownload} leftSection={<IconDownload size={16} />}>
                Download
              </Button>
            </Tooltip> */}
          </Group>
        </Group>

        {/* Unified scroll container so gutter & code are aligned and scroll together */}
        <Box ref={containerRef} className="code-view" style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <Box style={{ display: "flex", alignItems: "stretch", minWidth: "100%" }}>
            {/* Line numbers */}
            <Box style={{ width: 44, borderRight: "1px solid #e5e7eb", flexShrink: 0, paddingTop: 24 }}>
              <Box style={{ padding: "0 6px 0 4px", textAlign: "right" }}>
                {Array.from({ length: lineCount }, (_, i) => (
                  <Box key={i} style={{ color: "#94a3b8", fontSize, fontFamily: monoFont, lineHeight: `${linePx}px`, userSelect: "none" }}>
                    {i + 1}
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Code content (no internal shadows, no expand) */}
            <Box style={{ flex: 1, minWidth: 0 }}>
              <CodeHighlight language={language || "plaintext"} code={code} styles={codeStyles} withCopyButton={false} />
            </Box>
          </Box>
        </Box>

        {/* Bottom status bar */}
        <Group justify="space-between" px="sm" py={4}>
          <Text size="xs" c="dimmed">
            {lineCount} lines • {code.length} characters
          </Text>
          <Text size="xs" c="dimmed">
            UTF-8
          </Text>
        </Group>
      </Stack>
    </Card>
  );
}

function mapExtToLanguage(filePath) {
  if (!filePath) return "plaintext";
  const name = filePath.split("/").pop() || "";
  if (name.startsWith(".") && !name.includes(".")) return "plaintext";
  const ext = (name.split(".").pop() || "").toLowerCase();
  switch (ext) {
    case "js":
    case "mjs":
    case "cjs":
      return "javascript";
    case "jsx":
      return "tsx"; // treat jsx like tsx in mantine highlighter
    case "ts":
      return "typescript";
    case "tsx":
      return "tsx";
    case "json":
      return "json";
    case "md":
    case "mdx":
      return "markdown";
    case "py":
      return "python";
    case "java":
      return "java";
    case "kt":
      return "kotlin";
    case "swift":
      return "swift";
    case "rb":
      return "ruby";
    case "php":
      return "php";
    case "go":
      return "go";
    case "rs":
      return "rust";
    case "c":
    case "h":
      return "c";
    case "cpp":
    case "hpp":
    case "cc":
      return "cpp";
    case "cs":
      return "csharp";
    case "css":
      return "css";
    case "scss":
    case "sass":
      return "scss";
    case "html":
    case "htm":
      return "html";
    case "xml":
      return "xml";
    case "yml":
    case "yaml":
      return "yaml";
    case "sql":
      return "sql";
    case "sh":
    case "bash":
      return "bash";
    case "ini":
    case "env":
      return "ini";
    default:
      return "plaintext";
  }
}
