"use client";

import { useState, useEffect, useRef } from "react";
import { Alert, Box, Group, ScrollArea, Text, ActionIcon, Tooltip, Center, Menu, UnstyledButton, Switch, Stack } from "@mantine/core";
import { IconChevronDown, IconX, IconMaximize, IconCheck, IconRobot, IconDots } from "@tabler/icons-react";

import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";
import { CustomAILogo } from "./CustomAILogo";
import AiFeedbackPanel from "@/components/AiFeedbackPanel";

// ─── Tab icons (inline SVG) ───────────────────────────────────────────────
const AlertTabIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
const InlineTabIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
  </svg>
);
const ChatTabIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
  </svg>
);

const QuestionTabIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
    <polyline points="10 9 9 9 8 9"></polyline>
  </svg>
);

export function AiPanel() {
  const {
    user,
    aiInstruction,
    setAiInstruction,
    aiError,
    isAiLoading,
    files,
    activeFile,
    aiActiveTab,
    setAiActiveTab,
    aiErrorInput,
    setAiPanelOpen,
    editorRef,
    questionData,
    enableInlineAiScan,
    setEnableInlineAiScan,
  } = useWorkspaceEditorContext();

  const currentCode = (files && activeFile && files[activeFile]) || "";
  
  // Get current line from editor ref
  const [currentLine, setCurrentLine] = useState(0);

  useEffect(() => {
    if (editorRef?.current) {
      const updatePosition = () => {
        const pos = editorRef.current.getPosition();
        if (pos) setCurrentLine(pos.lineNumber - 1);
      };
      
      const disposable = editorRef.current.onDidChangeCursorPosition(updatePosition);
      updatePosition(); // Initial value
      
      return () => disposable.dispose();
    }
  }, [editorRef?.current]);


  const tabs = [
    { id: "soal", label: "Soal", Icon: QuestionTabIcon, color: "#3b82f6", gradient: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)" },
    { id: "error", label: "Error", Icon: AlertTabIcon, color: "#ef4444", gradient: "linear-gradient(135deg, #f87171 0%, #ef4444 100%)" },
    { id: "chat", label: "Chat AI", Icon: ChatTabIcon, color: "#6366f1", gradient: "linear-gradient(135deg, #818cf8 0%, #6366f1 100%)" },
  ];

  const activeTabObj = tabs.find(t => t.id === aiActiveTab) || tabs[0];
  const ActiveIcon = activeTabObj.Icon;

  return (
    <Box 
      style={{ 
        display: "flex", 
        flexDirection: "column", 
        height: "100%", 
        overflow: "hidden", 
        minHeight: 0,
        backgroundColor: "#f8fafc",
        borderRadius: "var(--mantine-radius-md)",
        boxShadow: "0 10px 30px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04)",
        border: "1px solid #e2e8f0",
      }}
    >
      <style>{AIPANEL_STYLES}</style>

      {/* ── Light Header Bar with Dropdown ── */}
      <Box className="wp-ai-light-header">
        <Group justify="space-between" align="center" style={{ width: "100%" }}>
          <Group gap="xs" align="center">
            <Group gap={10} align="center">
              <Box
                onClick={() => setAiPanelOpen(false)}
                style={{ 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center",
                  width: 34,
                  height: 34,
                  background: "rgba(240, 253, 244, 0.6)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  borderRadius: "10px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.08)";
                  e.currentTarget.style.borderColor = "#10b981";
                  e.currentTarget.style.backgroundColor = "#f0fdf4";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                  e.currentTarget.style.borderColor = "rgba(16, 185, 129, 0.3)";
                  e.currentTarget.style.backgroundColor = "rgba(240, 253, 244, 0.6)";
                }}
              >
                <Text 
                  fw={800} 
                  variant="gradient"
                  gradient={{ from: '#3b82f6', to: '#10b981', deg: 135 }}
                  style={{ 
                    userSelect: 'none', 
                    lineHeight: 1, 
                    fontSize: '22px', 
                    fontFamily: 'monospace'
                  }}
                >
                  &lt;
                </Text>
              </Box>

              <ActionIcon
                variant="transparent"
                size="lg"
                onClick={() => setAiPanelOpen(false)}
                style={{ transition: 'transform 0.2s' }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.15)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <CustomAILogo size={32} isDark={false} />
              </ActionIcon>
            </Group>
            <Text fw={800} size="sm" className="wp-ai-title" style={{ marginTop: "2px" }}>
              AI Assistant
            </Text>
          </Group>
          <Group gap="xs" align="center">
            {/* Dropdown Menu */}
            <Menu shadow="md" width={200} position="bottom-end" radius="md" offset={4}>
              <Menu.Target>
                <UnstyledButton className="wp-ai-dropdown-target" style={{ 
                  background: activeTabObj.gradient,
                  border: "none",
                }}>
                  <Group gap={8}>
                    <Box className="wp-ai-dropdown-icon" style={{ 
                      color: "#fff",
                      display: "flex",
                      alignItems: "center"
                    }}>
                      <ActiveIcon />
                    </Box>
                    <Text fw={700} size="sm" c="#fff">{activeTabObj.label}</Text>
                    <IconChevronDown size={14} style={{ color: "#fff", opacity: 0.8 }} />
                  </Group>
                </UnstyledButton>
              </Menu.Target>

              <Menu.Dropdown bg="#ffffff" style={{ border: "1px solid #e2e8f0" }}>
                {tabs.map(({ id, label, Icon, color, gradient }) => (
                  <Menu.Item
                    key={id}
                    onClick={() => setAiActiveTab(id)}
                    leftSection={<Icon />}
                    rightSection={aiActiveTab === id ? <IconCheck size={14} color={color} /> : null}
                    style={{
                      color: aiActiveTab === id ? "#fff" : "#64748b",
                      background: aiActiveTab === id ? gradient : "transparent",
                      fontWeight: aiActiveTab === id ? 700 : 500,
                      borderRadius: "6px",
                      margin: "2px 4px",
                    }}
                    className={`wp-ai-menu-item ${aiActiveTab === id ? "active" : ""}`}
                  >
                    {label}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </Box>

      {/* ── Content area ── */}
      <Box style={{ flex: 1, overflow: "hidden", minHeight: 0, background: "linear-gradient(135deg, #f0f6ff 0%, #f8fafc 50%, #f5f3ff 100%)" }}>
      
        {aiActiveTab === "soal" && (
          <ScrollArea style={{ height: "100%", padding: "20px" }}>
            {questionData ? (
              <Box className="wp-ai-soal-card">
                <Text fw={800} size="xl" mb="md" className="wp-ai-soal-title">{questionData.title}</Text>
                <Text size="md" style={{ whiteSpace: "pre-wrap", lineHeight: 1.7, color: "#1e293b", letterSpacing: "0.2px" }} mb="xl">
                  {questionData.instructions}
                </Text>
                {((questionData.test_cases && questionData.test_cases.length > 0) || questionData.expected_output) && (
                  <Box mt="xl">
                    {questionData.expected_output && (
                      <Box mb="lg" p="md" style={{ background: "rgba(59, 130, 246, 0.08)", borderRadius: "16px", border: "1px solid rgba(59, 130, 246, 0.18)" }}>
                        <Text size="xs" fw={800} c="#1d4ed8" tt="uppercase" letterSpacing={1} mb={8}>
                          Hasil yang Diharapkan
                        </Text>
                        <Box className="wp-ai-codeblock" style={{ background: "#ffffff", borderColor: "rgba(59, 130, 246, 0.18)" }}>
                          <Text size="sm" style={{ fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}>
                            {questionData.expected_output}
                          </Text>
                        </Box>
                      </Box>
                    )}
                    {/* Test cases label removed as requested; Expected output shown above */}

                    {questionData.test_cases && questionData.test_cases.length > 0 ? (
                      questionData.test_cases.map((tc, idx) => {
                        const hasInput = tc.input && tc.input !== "-";
                        const expectedVal = tc.expected || tc.expected_output || 
                          (Array.isArray(tc.expected_contains) ? tc.expected_contains.join(", ") : null);
                        
                        const requirements = [];
                        if (tc.min_lines) requirements.push(`Minimal ${tc.min_lines} baris kode`);
                        if (tc.max_lines) requirements.push(`Maksimal ${tc.max_lines} baris kode`);
                        if (tc.required_keywords) requirements.push(`Wajib ada: ${Array.isArray(tc.required_keywords) ? tc.required_keywords.join(", ") : tc.required_keywords}`);
                        if (tc.forbidden_keywords) requirements.push(`Dilarang ada: ${Array.isArray(tc.forbidden_keywords) ? tc.forbidden_keywords.join(", ") : tc.forbidden_keywords}`);
                        
                        return (
                          <Box key={idx} p="md" mb="md" className="wp-ai-testcase">
                            {hasInput && (
                              <Box mb="md">
                                <Text size="xs" fw={800} c="#6366f1" tt="uppercase" letterSpacing={1} mb={6}>Input</Text>
                                <Box className="wp-ai-codeblock">
                                  <Text size="sm" style={{ fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}>{tc.input}</Text>
                                </Box>
                              </Box>
                            )}

                            {(expectedVal || requirements.length === 0) && (
                              <Box mb={requirements.length > 0 ? "md" : 0}>
                                <Text size="xs" fw={800} c="#10b981" tt="uppercase" letterSpacing={1} mb={6}>Expected Output</Text>
                                <Box className="wp-ai-codeblock">
                                  <Text size="sm" style={{ fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}>
                                    {expectedVal || "-"}
                                  </Text>
                                </Box>
                              </Box>
                            )}

                            {requirements.length > 0 && (
                              <Box mt="md">
                                <Text size="xs" fw={800} c="#f59e0b" tt="uppercase" letterSpacing={1} mb={6}>Requirement</Text>
                                <Stack gap={6}>
                                  {requirements.map((req, i) => (
                                    <Text key={i} size="sm" c="#475569" fw={600}>• {req}</Text>
                                  ))}
                                </Stack>
                              </Box>
                            )}
                          </Box>
                        );
                      })
                    ) : (
                      questionData.expected_output && (
                        <Box p="md" mb="md" className="wp-ai-testcase">
                          <Box mb="md">
                            <Text size="xs" fw={800} c="#6366f1" tt="uppercase" letterSpacing={1} mb={6}>Input</Text>
                            <Box className="wp-ai-codeblock">
                              <Text size="sm" style={{ fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}>-</Text>
                            </Box>
                          </Box>
                          <Box>
                            <Text size="xs" fw={800} c="#10b981" tt="uppercase" letterSpacing={1} mb={6}>Expected Output</Text>
                            <Box className="wp-ai-codeblock">
                              <Text size="sm" style={{ fontFamily: "'Fira Code', 'JetBrains Mono', monospace" }}>{questionData.expected_output}</Text>
                            </Box>
                          </Box>
                        </Box>
                      )
                    )}
                  </Box>
                )}
              </Box>
            ) : (
              <Center style={{ height: "100%" }}>
                <Text c="dimmed" size="sm" fw={600}>Memuat instruksi soal...</Text>
              </Center>
            )}
          </ScrollArea>
        )}

        {/* Error / Chat → AiFeedbackPanel */}
        {(aiActiveTab === "error" || aiActiveTab === "chat") && (
          <Box style={{ height: "100%" }}>
            <AiFeedbackPanel
              user={user}
              code={currentCode}
              cursorLine={currentLine}
              language="java"
              defaultTab={aiActiveTab}
              initialErrorMessage={aiActiveTab === 'error' ? aiErrorInput : ''}
              isDark={false}
              hideTabSelector={true}
              hideHeader={true}
            />
          </Box>
        )}

      </Box>
    </Box>
  );
}

// ─── Local styles for the tab switcher ───────────────────────────────────────
const AIPANEL_STYLES = `
  .wp-ai-light-header {
    background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
    border-bottom: 1px solid #e2e8f0;
    padding: 12px 16px;
    flex-shrink: 0;
    z-index: 10;
  }
  
  .wp-ai-title {
    background: linear-gradient(135deg, #0f172a 0%, #334155 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    letter-spacing: -0.5px;
  }
  
  .wp-ai-dropdown-target {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 6px 12px;
    transition: all 0.2s ease;
  }
  .wp-ai-dropdown-target:hover {
    background: #f1f5f9;
    border-color: #cbd5e1;
  }

  .wp-ai-dropdown-icon {
    display: flex;
    align-items: center;
  }

  .wp-ai-header-btn {
    transition: background 0.2s, color 0.2s;
  }
  .wp-ai-header-btn:hover {
    background: rgba(0, 0, 0, 0.05);
    color: #0f172a;
  }

  .wp-ai-menu-item {
    transition: all 0.2s ease;
  }
  .wp-ai-menu-item:not(.active):hover {
    background: #dbeafe !important;
    color: #1e40af !important;
    transform: translateX(6px);
    box-shadow: 0 4px 15px rgba(59, 130, 246, 0.15);
    border: 1px solid #93c5fd !important;
  }
  .wp-ai-menu-item.active:hover {
    transform: translateX(4px);
    opacity: 0.95;
  }
  
  .wp-ai-soal-card {
    background: rgba(255, 255, 255, 0.6);
    backdrop-filter: blur(16px);
    border-radius: 16px;
    padding: 24px;
    border: 1px solid rgba(255, 255, 255, 0.8);
    box-shadow: 0 8px 32px rgba(31, 38, 135, 0.04);
  }

  .wp-ai-soal-title {
    background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    letter-spacing: -0.5px;
    display: inline-block;
  }
  
  .wp-ai-testcase {
    background: rgba(255, 255, 255, 0.95);
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    border-left: 4px solid #6366f1;
    box-shadow: 0 4px 12px rgba(0,0,0,0.02);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .wp-ai-testcase:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 20px rgba(99, 102, 241, 0.08);
    border-color: #c7d2fe;
  }

  .wp-ai-codeblock {
    background: #f8fafc;
    color: #334155;
    padding: 10px 14px;
    border-radius: 8px;
    overflow-x: auto;
    border: 1px solid #e2e8f0;
    box-shadow: inset 0 1px 3px rgba(0,0,0,0.02);
  }
`;