// src/app/auth/dashboard/workspace/ai-feedback/page.jsx
"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import AiFeedbackPanel from "@/components/AiFeedbackPanel";

// Lazy-load Monaco Editor (Next.js SSR safe)
const MonacoEditor = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#64748b", fontSize: 13 }}>
      Memuat editor...
    </div>
  ),
});

const DEMO_CODE = `public class Main {
    public static void main(String[] args) {
        // Coba tulis kode Java di sini
        System.out.println("Hello, World!");
        
        int angka = 42;
        String pesan = "Nilai angka adalah: " + angka;
        System.out.println(pesan);
        
        // Contoh penggunaan array
        int[] arr = {1, 2, 3, 4, 5};
        for (int i = 0; i < arr.length; i++) {
            System.out.println("arr[" + i + "] = " + arr[i]);
        }
    }
}`;

const DEMO_ERROR = `Exception in thread "main" java.lang.NullPointerException
\tat Main.main(Main.java:8)
\tCaused by: Cannot invoke "String.length()" because "str" is null`;

export default function AiFeedbackDemoPage() {
  const [code, setCode] = useState(DEMO_CODE);
  const [cursorLine, setCursorLine] = useState(0);
  const [activePanel, setActivePanel] = useState("chat"); // "error"|"inline"|"chat"
  const [panelVisible, setPanelVisible] = useState(true);
  const [simulatedError, setSimulatedError] = useState("");

  const handleEditorChange = useCallback((value) => {
    setCode(value || "");
  }, []);

  const handleEditorMount = useCallback((editor) => {
    editor.onDidChangeCursorPosition((e) => {
      setCursorLine(e.position.lineNumber - 1);
    });
  }, []);

  function handleSimulateError() {
    setSimulatedError(DEMO_ERROR);
    setActivePanel("error");
    setPanelVisible(true);
  }

  return (
    <div style={styles.page}>
      <style>{PAGE_STYLES}</style>

      {/* Top Bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <div style={styles.logo}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="10" rx="2" />
              <path d="M12 11V7" /><circle cx="12" cy="5" r="2" />
            </svg>
          </div>
          <span style={styles.logoText}>AI Feedback Studio</span>
          <span style={styles.topBarBadge}>Demo</span>
        </div>

        <div style={styles.topBarCenter}>
          <div style={styles.tabGroup}>
            {[
              { id: "error", label: "🔴 Error Feedback", desc: "Analisa error compile" },
              { id: "inline", label: "🟣 Inline Feedback", desc: "Saran saat mengetik" },
              { id: "chat", label: "🟢 Chat AI", desc: "Tanya jawab bebas" },
            ].map(({ id, label, desc }) => (
              <button
                key={id}
                className={`demo-tab-btn ${activePanel === id ? "active" : ""}`}
                onClick={() => { setActivePanel(id); setPanelVisible(true); }}
                title={desc}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={styles.topBarRight}>
          <button className="demo-action-btn demo-btn-red" onClick={handleSimulateError}>
            ⚡ Simulasi Error
          </button>
          <button className="demo-action-btn" onClick={() => setPanelVisible((v) => !v)}>
            {panelVisible ? "⊠ Sembunyikan Panel" : "☰ Tampilkan Panel"}
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div style={styles.main}>
        {/* Editor Area */}
        <div style={{ ...styles.editorArea, flex: panelVisible ? "1 1 0" : "1 1 100%" }}>
          <div style={styles.editorHeader}>
            <div style={styles.editorTitleRow}>
              <div style={styles.windowDots}>
                <span style={{ ...styles.dot, background: "#ef4444" }} />
                <span style={{ ...styles.dot, background: "#f59e0b" }} />
                <span style={{ ...styles.dot, background: "#22c55e" }} />
              </div>
              <span style={styles.editorFilename}>Main.java</span>
            </div>
            <div style={styles.editorMeta}>
              <span style={styles.editorMetaItem}>Baris: {cursorLine + 1}</span>
              <span style={styles.editorMetaItem}>Java</span>
              <span style={styles.editorMetaItem}>{code.split("\n").length} baris</span>
            </div>
          </div>

          {simulatedError && (
            <div style={styles.errorBanner}>
              <div style={styles.errorBannerTitle}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                Compile Error
              </div>
              <code style={styles.errorBannerCode}>{simulatedError}</code>
              <button style={styles.errorBannerClose} onClick={() => setSimulatedError("")}>✕</button>
            </div>
          )}

          <div style={{ flex: 1, overflow: "hidden" }}>
            <MonacoEditor
              height="100%"
              language="java"
              theme="vs-dark"
              value={code}
              onChange={handleEditorChange}
              onMount={handleEditorMount}
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                fontLigatures: true,
                lineNumbers: "on",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: "on",
                padding: { top: 12, bottom: 12 },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                renderLineHighlight: "all",
                bracketPairColorization: { enabled: true },
                guides: { bracketPairs: true },
              }}
            />
          </div>
        </div>

        {/* AI Feedback Panel */}
        {panelVisible && (
          <div style={styles.panelWrapper}>
            <AiFeedbackPanel
              code={code}
              cursorLine={cursorLine}
              language="java"
              defaultTab={activePanel}
              onClose={() => setPanelVisible(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = {
  page: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    background: "#080c14",
    color: "#e2e8f0",
    overflow: "hidden",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
  },
  topBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 16px",
    height: "50px",
    background: "#0d1117",
    borderBottom: "1px solid rgba(255,255,255,0.07)",
    gap: "12px",
    flexShrink: 0,
  },
  topBarLeft: { display: "flex", alignItems: "center", gap: "10px", minWidth: 0 },
  logo: {
    display: "flex", alignItems: "center", justifyContent: "center",
    width: 30, height: 30,
    background: "linear-gradient(135deg, #667eea, #764ba2)",
    borderRadius: 8,
    color: "white",
    flexShrink: 0,
  },
  logoText: { fontWeight: 700, fontSize: 14, color: "#e2e8f0", whiteSpace: "nowrap" },
  topBarBadge: {
    fontSize: 10, fontWeight: 700, color: "#a78bfa",
    background: "rgba(139,92,246,0.15)",
    border: "1px solid rgba(139,92,246,0.25)",
    padding: "2px 7px", borderRadius: 20,
    letterSpacing: "0.5px",
  },
  topBarCenter: { display: "flex", alignItems: "center", flex: 1, justifyContent: "center" },
  tabGroup: { display: "flex", gap: "4px" },
  topBarRight: { display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 },
  main: {
    display: "flex",
    flex: 1,
    gap: "0",
    overflow: "hidden",
  },
  editorArea: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    minWidth: 0,
    borderRight: "1px solid rgba(255,255,255,0.06)",
  },
  editorHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "8px 14px",
    background: "#0d1117",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    flexShrink: 0,
  },
  editorTitleRow: { display: "flex", alignItems: "center", gap: "10px" },
  windowDots: { display: "flex", gap: 5 },
  dot: { width: 10, height: 10, borderRadius: "50%", display: "block" },
  editorFilename: { fontSize: 12, color: "#94a3b8", fontFamily: "monospace" },
  editorMeta: { display: "flex", gap: 12 },
  editorMetaItem: { fontSize: 11, color: "#475569" },
  errorBanner: {
    display: "flex", alignItems: "flex-start", gap: "10px",
    padding: "10px 14px",
    background: "rgba(239,68,68,0.08)",
    borderBottom: "1px solid rgba(239,68,68,0.2)",
    flexShrink: 0,
    position: "relative",
  },
  errorBannerTitle: {
    display: "flex", alignItems: "center", gap: 5,
    fontSize: 11, fontWeight: 700, color: "#f87171",
    whiteSpace: "nowrap", flexShrink: 0, paddingTop: 1,
  },
  errorBannerCode: {
    fontSize: 11, color: "#fca5a5",
    fontFamily: "JetBrains Mono, monospace",
    lineHeight: 1.5, flex: 1, wordBreak: "break-all",
  },
  errorBannerClose: {
    position: "absolute", top: 8, right: 10,
    background: "none", border: "none", color: "#64748b",
    cursor: "pointer", fontSize: 13, padding: "0 4px",
  },
  panelWrapper: {
    width: "360px",
    flexShrink: 0,
    overflow: "hidden",
    borderLeft: "1px solid rgba(255,255,255,0.06)",
  },
};

const PAGE_STYLES = `
  .demo-tab-btn {
    padding: 6px 14px;
    border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.04);
    color: #64748b;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .demo-tab-btn:hover { background: rgba(255,255,255,0.08); color: #94a3b8; }
  .demo-tab-btn.active { background: rgba(139,92,246,0.15); color: #a78bfa; border-color: rgba(139,92,246,0.3); }

  .demo-action-btn {
    padding: 6px 12px;
    border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.1);
    background: rgba(255,255,255,0.06);
    color: #94a3b8;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .demo-action-btn:hover { background: rgba(255,255,255,0.1); color: #e2e8f0; }
  .demo-btn-red { background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.2); }
  .demo-btn-red:hover { background: rgba(239,68,68,0.2); }
`;
