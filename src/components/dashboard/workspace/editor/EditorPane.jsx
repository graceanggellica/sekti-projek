"use client";
import { useState, useRef } from "react";
import { registerCompletion } from 'monacopilot';
import { useRouter } from "next/navigation";
import Editor, { DiffEditor } from "@monaco-editor/react";
import { ActionIcon, Alert, Badge, Box, Button, Card, Code, Group, Menu, Paper, ScrollArea, Tabs, Text, Textarea, Title, Tooltip, Divider, Stack, Loader, Modal, Center } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { IconArrowBack, IconArrowLeft, IconArrowForward, IconCheck, IconDownload, IconFile, IconPlus, IconTerminal, IconX, IconLock, IconCalendar, IconExternalLink, IconBook, IconRobot, IconMoon, IconSun, IconSparkles, IconBrain, IconInfoCircle, IconCode, IconPlayerPlay, IconLink, IconMaximize, IconArrowBackUp, IconArrowForwardUp, IconBookmark, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { XAPI_VERBS } from "@/lib/xapi-helpers";
import { ENABLE_SCORING } from "@/lib/featureFlags";
import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";
import { CustomAILogo } from "./CustomAILogo";
import { motion } from "framer-motion";

const AnimatedErrorLaptop = () => {
  return (
    <Box style={{ position: 'relative', width: 160, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes float-image {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
          100% { transform: translateY(0px); }
        }
        .animated-laptop-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          mix-blend-mode: multiply;
          animation: float-image 3s ease-in-out infinite;
        }
      `}} />
      {/* 
        Pastikan kamu menyimpan gambar laptop-nya di folder public/images/
        dengan nama error-laptop.png (atau sesuaikan namanya di src bawah ini)
      */}
      <img
        src="/images/error-laptop.png"
        alt="Error Laptop"
        className="animated-laptop-img"
        draggable={false}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      />
    </Box>
  );
}

export function EditorPane() {
  const router = useRouter();
  const errorBoxRef = useRef(null);
  const {
    workspaceLoadError,
    workspaceTitle,
    open,
    sendEvent,
    tabFileNames,
    activeFile,
    setActiveFile,
    closeFile,
    files,
    handleEditorChange,
    handleEditorDidMount: baseHandleEditorDidMount,
    editorHeight,
    editorHeightResizeRef,
    setIsResizingEditorHeight,
    isResizingEditorHeight,
    runCode,
    isRunning,
    isAgentRunning,
    agentIteration,
    undo,
    redo,
    fileHistory,
    historyPointer,
    downloadCurrentFile,
    downloadAllFiles,
    quickSave,
    output,
    isReadOnly,
    projectMeta,
    requireRatingBefore,
    aiPanelOpen,
    setAiPanelOpen,
    setAiActiveTab,
    setAiErrorInput,
    aiOutputAnalysis,
    setAiOutputAnalysis,
    isAiOutputLoading,
    analyzeOutputError,
    isAiScanning,
    isSmall,
    isLocalDark,
    toggleLocalDark,
    projectId,
    submission,
    triggerAiScan,
    proposedCode,
    proposeCodeChange,
    proposeFixForMarker,
    acceptProposedCode,
    rejectProposedCode,
  } = useWorkspaceEditorContext();

  const isErrorOutput = !!output && /error|exception|fail|kesalahan/i.test(output);

  const handleEditorDidMount = (editor, monaco) => {
    // Register command untuk menerapkan perbaikan AI dari hover
    editor.addCommand(monaco.KeyCode.F9, (markerJson) => {
      try {
        const marker = JSON.parse(markerJson);
        proposeFixForMarker(marker);
      } catch (e) {
        console.error("Gagal menjalankan perintah perbaikan:", e);
      }
    });

    const JAVA_KEYWORDS = [
      "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const",
      "continue", "default", "do", "double", "else", "enum", "extends", "final", "finally", "float",
      "for", "goto", "if", "implements", "import", "instanceof", "int", "interface", "long", "native",
      "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp",
      "super", "switch", "synchronized", "this", "throw", "throws", "transient", "try", "void", "volatile", "while"
    ];

    monaco.languages.registerCompletionItemProvider("java", {
      provideCompletionItems: (model, position) => {
        const suggestions = [
          ...JAVA_KEYWORDS.map(k => ({
            label: k,
            kind: monaco.languages.CompletionItemKind.Keyword,
            insertText: k,
          })),
          {
            label: "System.out.println",
            kind: monaco.languages.CompletionItemKind.Method,
            insertText: "System.out.println(${1});",
            insertTextRules: monaco.languages.CompletionItemInsertValueRule.InsertAsSnippet,
            detail: "Print to standard output"
          },
          {
            label: "public static void main",
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: "public static void main(String[] args) {\n\t${1}\n}",
            insertTextRules: monaco.languages.CompletionItemInsertValueRule.InsertAsSnippet,
            detail: "Main method declaration"
          },
          {
            label: "public class",
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: "public class ${1:Main} {\n\t${2}\n}",
            insertTextRules: monaco.languages.CompletionItemInsertValueRule.InsertAsSnippet,
          }
        ];
        return { suggestions };
      },
    });

    // Daftarkan command internal untuk menangkap klik dari link di hover
    monaco.editor.registerCommand("lms.applyFix", (_, markerJson) => {
      try {
        const marker = JSON.parse(decodeURIComponent(markerJson));
        proposeFixForMarker(marker);
      } catch (e) {
        console.error("Gagal memproses perbaikan:", e);
      }
    });


    // Plugin Hover AI
    monaco.languages.registerHoverProvider("java", {
      provideHover: async (model, position) => {
        const markers = monaco.editor.getModelMarkers({ resource: model.uri });
        const marker = markers.find(
          (m) =>
            position.lineNumber >= m.startLineNumber &&
            position.lineNumber <= m.endLineNumber
        );

        if (!marker) return null;

        try {
          const res = await fetch("/api/ai/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "chat",
              language: "java",
              code: model.getValue(),
              question: `Jelaskan error ini secara singkat dan berikan solusinya dalam 2-3 kalimat saja, gunakan bahasa Indonesia yang mudah dipahami pelajar SMK. Jelaskan penyebabnya, barisnya, dan bagaimana memperbaikinya: "${marker.message}" pada baris ${marker.startLineNumber}`,
              history: [],
            }),
          });

          const data = await res.json();
          const aiExplanation = (data.response || "").trim();
          const explanationText = aiExplanation || `AI belum bisa menjelaskan sekarang. Error: ${marker.message}`;

          return {
            range: new monaco.Range(
              marker.startLineNumber,
              marker.startColumn,
              marker.endLineNumber,
              marker.endColumn
            ),
            contents: [
              { value: `💡 **Saran AI:**\n\n${explanationText}` },
              {
                // Use single stringify + encodeURIComponent and wrap URL in <> to ensure markdown parses correctly
                value: `\n\n---\n\n[✨ **Terapkan Perbaikan AI**](<command:lms.applyFix?${encodeURIComponent(JSON.stringify(marker))}>)`,
                isTrusted: true
              }
            ]
          };
        } catch {
          return {
            range: new monaco.Range(
              marker.startLineNumber,
              marker.startColumn,
              marker.endLineNumber,
              marker.endColumn
            ),
            contents: [
              { value: "💡 *AI sedang tidak tersedia saat ini.*" },
            ],
          };
        }
      },
    });

    // Plugin Monacopilot untuk Autocomplete AI (Tab to complete)
    const completion = registerCompletion(monaco, editor, {
      endpoint: '/api/ai/complete',
      language: 'java',
      trigger: 'onIdle', // Memunculkan auto-complete saat user berhenti mengetik sebentar
    });

    baseHandleEditorDidMount(editor, monaco);
  };

  const isDark = isLocalDark;

  const handleBeforeMount = (monaco) => {
    monaco.editor.defineTheme('customLmsThemeLight', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editorHoverWidget.background': '#ffffff',
        'editorHoverWidget.border': '#cbd5e1',
      }
    });
    monaco.editor.defineTheme('customLmsThemeDark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editorHoverWidget.background': '#0f172a',
        'editorHoverWidget.border': '#334155',
      }
    });
  };

  return (
    <>
      {workspaceLoadError && (
        <Alert color="red" mb="md" title="Error Memuat Project">
          {workspaceLoadError}
        </Alert>
      )}

      <Card shadow="xs" padding="xs" bg={isDark ? "#1A1B1E" : "#ffffff"} c={isDark ? "#C1C2C5" : undefined} style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, height: "100%", border: isDark ? "1px solid #2C2E33" : "none" }}>
        <Group justify="space-between" mb="xs" px="xs" py="4">
          <Group gap="md">
            <Tooltip label="Kembali ke halaman tugas" position="bottom" withArrow>
              <Box
                component="button"
                onClick={() => router.back()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 34,
                  height: 34,
                  background: "linear-gradient(135deg, #20c997 0%, #12b886 100%)",
                  border: "none",
                  borderRadius: "50%",
                  cursor: "pointer",
                  color: "white",
                  boxShadow: "0 2px 10px rgba(32, 201, 151, 0.4)",
                  transition: "all 0.2s ease",
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.1)";
                  e.currentTarget.style.boxShadow = "0 4px 16px rgba(32, 201, 151, 0.55)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                  e.currentTarget.style.boxShadow = "0 2px 10px rgba(32, 201, 151, 0.4)";
                }}
              >
                <IconArrowLeft size={17} stroke={2.5} />
              </Box>
            </Tooltip>
            <Group gap="xs" align="center">
              <Box style={{
                background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
                borderRadius: "8px",
                width: 32,
                height: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white"
              }}>
                <IconCode size={20} stroke={2.5} />
              </Box>
              <Text fw={800} size="xl" c={isDark ? "#C1C2C5" : "#1e293b"} style={{ letterSpacing: "-0.5px" }}>
                {workspaceTitle || "Code Editor"}
              </Text>
            </Group>
            <Group gap="xs">
              {projectMeta?.taskInfo ? (
                <>
                  <Badge
                    variant="outline"
                    color="cyan"
                    radius="md"
                    size="md"
                    style={{
                      background: isDark ? "rgba(6, 182, 212, 0.1)" : "#ecfeff",
                      border: "1px solid #67e8f9",
                      color: isDark ? "#22d3ee" : "#0e7490",
                      fontWeight: 700,
                      textTransform: "uppercase"
                    }}
                    leftSection={<IconBook size={14} />}
                  >
                    {projectMeta.taskInfo.questionTitle}
                  </Badge>

                  {projectMeta.taskInfo.deadline && (
                    <Badge
                      variant="outline"
                      color="teal"
                      radius="md"
                      size="md"
                      style={{
                        background: isDark ? "rgba(32, 201, 151, 0.1)" : "#f0fdf4",
                        border: "1px solid #86efac",
                        color: isDark ? "#20c997" : "#166534",
                        fontWeight: 700,
                        textTransform: "uppercase"
                      }}
                      leftSection={<IconCalendar size={14} />}
                    >
                      Deadline {new Date(projectMeta.taskInfo.deadline).toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}
                    </Badge>
                  )}
                </>
              ) : (
                <Badge
                  variant="outline"
                  color="gray"
                  radius="md"
                  size="md"
                  leftSection={<IconBook size={14} />}
                >
                  LATIHAN MANDIRI
                </Badge>
              )}
            </Group>

            {ENABLE_SCORING && isReadOnly && submission && (
              <Group gap="xs" style={{ display: 'none' }}>
                {(submission.scoreCorrectness !== null || submission.scoreLogic !== null || submission.scoreStructure !== null) ? (
                  <Tooltip label={
                    <Stack gap={4}>
                      <Text size="xs">Kebenaran: {submission.scoreCorrectness || 0}</Text>
                      <Text size="xs">Logika: {submission.scoreLogic || 0}</Text>
                      <Text size="xs">Struktur: {submission.scoreStructure || 0}</Text>
                    </Stack>
                  }>
                    <Badge
                      variant="filled"
                      color="teal"
                      size="lg"
                      radius="sm"
                      leftSection={<IconSparkles size={16} />}
                      style={{ cursor: 'help' }}
                    >
                      Nilai: {submission.grade || 0}/10
                    </Badge>
                  </Tooltip>
                ) : (
                  <Badge
                    variant="filled"
                    color="teal"
                    size="lg"
                    radius="sm"
                    leftSection={<IconSparkles size={16} />}
                  >
                    Nilai: {submission.grade || 0}/10
                  </Badge>
                )}

              </Group>
            )}

          </Group>
          <Group gap="xs">
            {isReadOnly && (
              <Tooltip label="Mode Read-Only - File tidak dapat diedit">
                <Box style={{ display: 'flex', alignItems: 'center' }}>
                  <IconLock size={18} color="orange" />
                </Box>
              </Tooltip>
            )}

            {isAiScanning ? (
              <Tooltip label="AI sedang memindai kode...">
                <Group gap={6} px="sm" style={{
                  background: isDark ? "rgba(32, 201, 151, 0.1)" : "#ecfdf5",
                  borderRadius: "20px",
                  border: isDark ? "1px solid rgba(32, 201, 151, 0.2)" : "1px solid #a7f3d0",
                  height: 32,
                  boxShadow: "0 2px 4px rgba(16, 185, 129, 0.05)"
                }}>
                  <Loader size={14} color="#10b981" type="oval" />
                  <Text size="sm" fw={700} c="#10b981">Scanning...</Text>
                </Group>
              </Tooltip>
            ) : (
              <Tooltip label="Cek kesalahan kode dengan AI">
                <ActionIcon
                  variant="light"
                  color="teal"
                  size="md"
                  onClick={triggerAiScan}
                  style={{ borderRadius: "8px" }}
                >
                  <IconSparkles size={18} />
                </ActionIcon>
              </Tooltip>
            )}

            <Tooltip label={aiPanelOpen ? "Tutup AI Assistant" : "Buka AI Assistant"} position="bottom" withArrow>
              <Box
                component="button"
                onClick={() => setAiPanelOpen(!aiPanelOpen)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  background: aiPanelOpen
                    ? "linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)"
                    : (isDark ? "#25262b" : "#f1f5f9"),
                  border: aiPanelOpen
                    ? "none"
                    : (isDark ? "1px solid #373A40" : "1px solid #e2e8f0"),
                  borderRadius: "20px",
                  padding: "5px 11px 5px 7px",
                  cursor: "pointer",
                  boxShadow: aiPanelOpen ? "0 2px 10px rgba(124, 58, 237, 0.4)" : "none",
                  transition: "all 0.25s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.opacity = "0.88"; }}
                onMouseLeave={(e) => { e.currentTarget.style.opacity = "1"; }}
              >
                <Box style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  background: aiPanelOpen ? "rgba(255,255,255,0.2)" : "linear-gradient(135deg, #7c3aed 0%, #6366f1 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <CustomAILogo size={13} isDark={aiPanelOpen ? false : isDark} />
                </Box>
                <span style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: aiPanelOpen ? "white" : (isDark ? "#a78bfa" : "#6d28d9"),
                  letterSpacing: "0.02em",
                }}>AI</span>
                {aiPanelOpen
                  ? <IconChevronRight size={13} color="rgba(255,255,255,0.8)" stroke={2.5} />
                  : <IconChevronLeft size={13} color={isDark ? "#a78bfa" : "#7c3aed"} stroke={2.5} />
                }
              </Box>
            </Tooltip>
          </Group>

        </Group>

        <Box px="md" py="sm" style={{ borderBottom: `1px solid ${isDark ? '#373A40' : '#e9ecef'}`, background: isDark ? "#1A1B1E" : "#f8fafc" }}>
          <Group justify="space-between" wrap="nowrap">
            <ScrollArea style={{ flex: 1 }}>
              <Group gap="sm" wrap="nowrap">
                {tabFileNames.map((fileName) => {
                  const isActive = activeFile === fileName;
                  return (
                    <Paper
                      key={fileName}
                      title={fileName}
                      style={{
                        padding: "6px 14px",
                        border: isActive ? "1px solid #c4b5fd" : "1px solid transparent",
                        backgroundColor: isActive ? (isDark ? 'rgba(139, 92, 246, 0.1)' : '#f3e8ff') : (isDark ? '#2C2E33' : '#ffffff'),
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                        borderRadius: "20px",
                        boxShadow: isActive ? "none" : "0 1px 2px rgba(0,0,0,0.05)",
                        transition: "all 0.2s ease",
                      }}
                      onClick={() => {
                        if (!requireRatingBefore("berpindah file")) {
                          return;
                        }
                        setActiveFile(fileName);
                        sendEvent(
                          XAPI_VERBS.interacted,
                          `/auth/dashboard/workspace/editor/file/${encodeURIComponent(fileName)}`,
                          `Switch tab ke ${fileName}`,
                          "http://adlnet.gov/expapi/activities/resource"
                        );
                      }}
                    >
                      <Text
                        size="sm"
                        fw={isActive ? 700 : 500}
                        c={isActive ? "#6d28d9" : "dimmed"}
                        style={{ letterSpacing: "0.2px" }}
                      >
                        {fileName.split("/").pop()}
                      </Text>
                      {isActive && (
                        <Box style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#10b981" }} />
                      )}
                      {!isReadOnly && tabFileNames.length > 1 && (
                        <ActionIcon
                          size="xs"
                          variant="transparent"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeFile(fileName);
                          }}
                          color={isActive ? "#6d28d9" : "gray"}
                        >
                          <IconX size={12} />
                        </ActionIcon>
                      )}
                    </Paper>
                  );
                })}

                {!isReadOnly && (
                  <Tooltip label="Tambah file baru">
                    <ActionIcon
                      variant="default"
                      size="md"
                      radius="xl"
                      style={{ border: "none", boxShadow: "0 1px 2px rgba(0,0,0,0.05)", background: "#ffffff" }}
                      onClick={() => {
                        if (!requireRatingBefore("menambah file baru")) return;
                        open();
                        sendEvent(
                          XAPI_VERBS.initialized,
                          "/auth/dashboard/workspace/editor/file#create",
                          "Buka modal Create New File",
                          "http://adlnet.gov/expapi/activities/interaction"
                        );
                      }}
                    >
                      <IconPlus size={16} color="#64748b" />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
            </ScrollArea>
          </Group>
        </Box>

        <Box className="editor-container" style={{ flex: "0 0 auto", minHeight: "100px", height: `${editorHeight}px`, position: "relative" }}>
          {false && proposedCode ? (
            <Box style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", position: "relative" }}>
              {/* Action Bar for AI Fix */}
              <Box
                style={{
                  padding: "10px 16px",
                  background: "#1e293b",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #334155",
                  zIndex: 100
                }}
              >
                <Group gap="sm">
                  <Box style={{ background: "#f59e0b", padding: "4px", borderRadius: "4px", display: "flex" }}>
                    <IconSparkles size={14} color="#fff" />
                  </Box>
                  <Text size="sm" fw={700} c="#fff">AI Mengusulkan Perbaikan Kode</Text>
                  <Text size="xs" c="#94a3b8" fw={500}>(Garis merah = Kode Lama, Garis hijau = Perbaikan AI)</Text>
                </Group>
                <Group gap="xs">
                  <Button
                    size="compact-xs"
                    color="gray"
                    variant="subtle"
                    leftSection={<IconX size={14} />}
                    onClick={rejectProposedCode}
                    style={{ color: "#cbd5e1" }}
                  >
                    Reject
                  </Button>
                  <Button
                    size="compact-xs"
                    color="green"
                    variant="filled"
                    leftSection={<IconCheck size={14} />}
                    onClick={acceptProposedCode}
                    style={{ fontWeight: 800, boxShadow: "0 4px 12px rgba(34, 197, 94, 0.3)" }}
                  >
                    Accept Fix
                  </Button>
                </Group>
              </Box>

              <Box style={{ flex: 1, minHeight: 0 }}>
                <DiffEditor
                  height="100%"
                  language="java"
                  original={files[activeFile] || ""}
                  modified={proposedCode}
                  theme={isDark ? "vs-dark" : "vs-light"}
                  options={{
                    renderSideBySide: false, // Membuat merah dan hijau bertumpuk (Inline)
                    readOnly: true,
                    originalEditable: false,
                    automaticLayout: true,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    diffWordWrap: "on",
                    useInlineViewWhenSpaceIsLimited: false,
                    fontSize: 14,
                  }}
                />
              </Box>
            </Box>
          ) : (
            <Editor
              height="100%"
              language="java"
              theme={isDark ? "customLmsThemeDark" : "customLmsThemeLight"}
              value={files[activeFile] || ""}
              onChange={isReadOnly ? undefined : handleEditorChange}
              beforeMount={handleBeforeMount}
              onMount={handleEditorDidMount}
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 14,
                lineNumbers: "on",
                roundedSelection: false,
                scrollbar: { vertical: "auto", horizontal: "auto" },
                automaticLayout: true,
                tabSize: 4,
                insertSpaces: true,
                wordBasedSuggestions: !isReadOnly,
                suggestOnTriggerCharacters: !isReadOnly,
                formatOnType: !isReadOnly,
                formatOnPaste: !isReadOnly,
                selectOnLineNumbers: true,
                folding: true,
                foldingHighlight: true,
                showFoldingControls: "mouseover",
                matchBrackets: "always",
                quickSuggestions: !isReadOnly,
                suggest: {
                  showKeywords: !isReadOnly,
                  showMethods: !isReadOnly,
                  showFunctions: !isReadOnly,
                  showClasses: !isReadOnly
                },
                contextmenu: false,
                readOnly: isReadOnly,
                hover: { enabled: true },
                glyphMargin: true,
                lightbulb: { enabled: true },
              }}
            />
          )}

          {!isReadOnly && (
            <div
              ref={editorHeightResizeRef}
              onMouseDown={() => setIsResizingEditorHeight(true)}
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: isResizingEditorHeight ? 8 : 4,
                cursor: "row-resize",
                backgroundColor: isResizingEditorHeight ? "#20c997" : (isDark ? "#2d333b" : "#e1e4e8"),
                borderTop: isResizingEditorHeight ? "1px solid #20c997" : "none",
                borderBottom: "2px solid #20c997", // Always show the green line at the bottom
                zIndex: 100,
                transition: "all 0.2s ease",
                opacity: 0.8
              }}
            />
          )}
        </Box>

        <Group mt="md" justify="space-between" align="center" style={{ borderTop: `1px solid ${isDark ? '#373A40' : '#e9ecef'}`, paddingTop: 12, paddingBottom: 8, paddingLeft: 12, paddingRight: 12 }}>
          <Group gap="sm">
            <Tooltip label={isReadOnly ? "Run dinonaktifkan dalam mode read-only" : "Jalankan code"}>
              <span>
                <Button
                  onClick={() => {
                    if (requireRatingBefore("menjalankan kode")) {
                      runCode();
                    }
                  }}
                  color={isDark ? "teal" : "teal"}
                  variant="filled"
                  radius="md"
                  loading={isRunning || isAgentRunning}
                  leftSection={isAgentRunning ? <IconSparkles size={16} /> : <IconPlayerPlay size={16} />}
                  disabled={isReadOnly || isRunning || isAgentRunning}
                  style={{
                    opacity: isReadOnly ? 0.5 : 1,
                    transition: "all 0.3s ease",
                    background: isAgentRunning ? "linear-gradient(135deg, #059669 0%, #10b981 100%)" : "#10b981",
                    fontWeight: 700,
                    paddingLeft: 20,
                    paddingRight: 20
                  }}
                >
                  {isAgentRunning ? `AI Fixing... (${agentIteration}/3)` : "Run"}
                </Button>
              </span>
            </Tooltip>

            {(() => {
              const isUndoDisabled = isReadOnly || !fileHistory[activeFile] || (historyPointer[activeFile] ?? -1) <= 0;
              return (
                <Button
                  variant="default"
                  radius="md"
                  leftSection={<IconArrowBackUp size={16} stroke={2.5} />}
                  onClick={undo}
                  disabled={isUndoDisabled}
                  style={{
                    opacity: isUndoDisabled ? 0.5 : 1,
                    fontWeight: 700,
                    color: isUndoDisabled ? "#94a3b8" : "#3730a3",
                    border: "1px solid #e2e8f0",
                    cursor: isUndoDisabled ? "not-allowed" : "pointer"
                  }}
                >
                  Undo
                </Button>
              );
            })()}
            {(() => {
              const isRedoDisabled = isReadOnly || !fileHistory[activeFile] || (historyPointer[activeFile] ?? -1) >= (fileHistory[activeFile]?.length ?? 0) - 1;
              return (
                <Button
                  variant="default"
                  radius="md"
                  leftSection={<IconArrowForwardUp size={16} stroke={2.5} />}
                  onClick={redo}
                  disabled={isRedoDisabled}
                  style={{
                    opacity: isRedoDisabled ? 0.5 : 1,
                    fontWeight: 700,
                    color: isRedoDisabled ? "#94a3b8" : "#3730a3",
                    border: "1px solid #e2e8f0",
                    cursor: isRedoDisabled ? "not-allowed" : "pointer"
                  }}
                >
                  Redo
                </Button>
              );
            })()}

            {/* Download tetap bisa digunakan dalam read-only mode */}
            <Menu>
              <Menu.Target>
                <Button variant="default" radius="md" leftSection={<IconDownload size={16} stroke={2.5} />} style={{ fontWeight: 700, color: "#2563eb", border: "1px solid #bfdbfe" }}>
                  Download
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconFile size={14} />} onClick={downloadCurrentFile} disabled={!activeFile}>
                  Download Current File ({activeFile.split("/").pop()})
                </Menu.Item>
                <Menu.Item leftSection={<IconDownload size={14} />} onClick={downloadAllFiles} disabled={Object.keys(files).length === 0}>
                  Download All Files
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>

            <Tooltip label={isReadOnly ? "Save dinonaktifkan dalam mode read-only" : "Simpan perubahan"}>
              <span>
                <Button
                  variant="light"
                  color="blue"
                  radius="md"
                  leftSection={<IconBookmark size={16} stroke={2.5} />}
                  onClick={async () => {
                    await quickSave();
                    // Redirect ke dashboard workspace setelah save manual
                    router.push("/auth/dashboard/workspace");
                  }}
                  disabled={isReadOnly}
                  style={{ opacity: isReadOnly ? 0.5 : 1, fontWeight: 700, backgroundColor: "#eff6ff", color: "#2563eb" }}
                >
                  Save Project
                </Button>
              </span>
            </Tooltip>
          </Group>
        </Group>

        <Divider color={isDark ? "#2C2E33" : "#e9ecef"} my="xs" />

        <Box px="xs" pb="xs" style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <Tabs
            defaultValue="output"
            color="violet"
            style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}
            onChange={(val) =>
              sendEvent(
                XAPI_VERBS.interacted,
                `/auth/dashboard/workspace/editor/tabs/${val}`,
                `Switch tab: ${val}`,
                "http://adlnet.gov/expapi/activities/interaction"
              )
            }
          >
            <Tabs.List style={{ borderBottom: "none", marginBottom: 8, paddingLeft: 12 }}>
              <Tabs.Tab value="output" leftSection={<IconTerminal size={16} />}>
                Output
              </Tabs.Tab>
              <Tabs.Tab value="stdin" disabled={isReadOnly}>
                Stdin {isReadOnly && "(Disabled)"}
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="output" style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, paddingLeft: 12, paddingRight: 12 }}>
              {output && /error|exception|fail/i.test(output) ? (
                <Box
                  ref={errorBoxRef}
                  style={{
                    backgroundColor: isDark ? "rgba(239, 68, 68, 0.1)" : "#fef2f2",
                    borderRadius: "12px",
                    border: isDark ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid #fecaca",
                    padding: "16px",
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    position: "relative",
                    overflow: "hidden"
                  }}
                >
                  <Box style={{ position: "absolute", top: "50%", transform: "translateY(-50%)", right: 24, mixBlendMode: "multiply", zIndex: 10 }}>
                    <motion.div
                      drag
                      dragConstraints={errorBoxRef}
                      whileHover={{ scale: 1.05 }}
                      whileDrag={{ scale: 1.1, cursor: "grabbing" }}
                      style={{ cursor: "grab" }}
                    >
                      <AnimatedErrorLaptop />
                    </motion.div>
                  </Box>

                  <Group gap="xs" mb="sm" style={{ zIndex: 1, position: "relative" }}>
                    <Box style={{ background: "#ef4444", borderRadius: "50%", padding: 2, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <IconX size={14} color="white" stroke={3} />
                    </Box>
                    <Text fw={800} c="#ef4444" size="sm">Errors:</Text>
                  </Group>
                  <ScrollArea style={{ flex: 1, zIndex: 1, position: "relative", paddingRight: "140px" }}>
                    <Code
                      block
                      styles={{
                        root: {
                          width: "100%",
                          backgroundColor: "transparent",
                          whiteSpace: "pre-wrap",
                          color: isDark ? "#E9ECEF" : "#1A1B1E",
                          fontSize: "13px",
                          lineHeight: "1.6"
                        }
                      }}
                    >
                      {output}
                    </Code>
                  </ScrollArea>
                  <Box mt="md" style={{ zIndex: 1, position: "relative" }}>
                    <Button
                      size="sm"
                      radius="md"
                      leftSection={<IconSparkles size={16} />}
                      onClick={() => analyzeOutputError(output)}
                      style={{
                        fontWeight: 700,
                        background: "linear-gradient(135deg, #f43f5e 0%, #fb7185 100%)",
                        border: "none",
                        color: "white",
                        paddingLeft: 16,
                        paddingRight: 16,
                        boxShadow: "0 4px 14px rgba(244, 63, 94, 0.3)"
                      }}
                    >
                      Analisa Error dengan AI
                    </Button>
                    {isAiOutputLoading && (
                      <Group gap="xs" mt="sm">
                        <Loader size="xs" color="red" />
                        <Text size="xs" c="red" fw={600}>Membuka AI Assistant...</Text>
                      </Group>
                    )}
                  </Box>
                </Box>
              ) : (
                <Box
                  style={{
                    backgroundColor: isDark ? "#0C0D0E" : "#f8f9fa",
                    borderRadius: "12px",
                    border: isDark ? "1px solid #2C2E33" : "1px solid #e9ecef",
                    padding: "12px",
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0
                  }}
                >
                  <ScrollArea style={{ flex: 1 }}>
                    <Code
                      block
                      styles={{
                        root: {
                          width: "100%",
                          backgroundColor: "transparent",
                          whiteSpace: "pre-wrap",
                          color: isDark ? "#E9ECEF" : "#1A1B1E",
                          fontSize: "13px",
                          lineHeight: "1.6"
                        }
                      }}
                    >
                      {output || "Output will appear here after running your code..."}
                    </Code>
                  </ScrollArea>
                </Box>
              )}
            </Tabs.Panel>

            <Tabs.Panel value="stdin">
              <Textarea
                placeholder={isReadOnly ? "Stdin dinonaktifkan dalam mode read-only" : "Text entered here will be sent to stdin"}
                autosize
                minRows={3}
                maxRows={6}
                disabled={isReadOnly}
                styles={{
                  input: {
                    backgroundColor: isDark ? "#0C0D0E" : "#ffffff",
                    color: isDark ? "#C1C2C5" : undefined,
                    borderColor: isDark ? "#2C2E33" : undefined,
                    fontFamily: "monospace"
                  }
                }}
              />
            </Tabs.Panel>
          </Tabs>
        </Box>
      </Card>
    </>
  );
}
