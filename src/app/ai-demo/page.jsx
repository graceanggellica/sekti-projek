// src/app/ai-demo/page.jsx
// Public demo page - showcases AI Feedback Panel with live code editor
"use client";

import { useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import AiFeedbackPanel from "@/components/AiFeedbackPanel";

const MonacoEditor = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => (
    <div style={{ display:"flex",alignItems:"center",justifyContent:"center",height:"100%",color:"#475569",fontSize:13,fontFamily:"sans-serif",gap:10 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:"spin 1s linear infinite" }}>
        <circle cx="12" cy="12" r="10" strokeOpacity="0.3"/>
        <path d="M12 2a10 10 0 0110 10"/>
      </svg>
      Memuat editor...
    </div>
  ),
});

const SAMPLE_CODES = {
  java: `public class Main {
    public static void main(String[] args) {
        // Halo dunia!
        String pesan = "Hello, World!";
        System.out.println(pesan);

        // Contoh array
        int[] arr = {1, 2, 3, 4, 5};
        int jumlah = 0;
        for (int angka : arr) {
            jumlah += angka;
        }
        System.out.println("Jumlah: " + jumlah);

        // Contoh class
        Hewan kucing = new Hewan("Kucing", 2);
        kucing.bersuara();
    }
}

class Hewan {
    private String nama;
    private int umur;

    public Hewan(String nama, int umur) {
        this.nama = nama;
        this.umur = umur;
    }

    public void bersuara() {
        System.out.println(nama + " (umur " + umur + ") berkata: Meow!");
    }
}`,
  python: `def hitung_faktorial(n):
    """Menghitung faktorial dari n."""
    if n <= 1:
        return 1
    return n * hitung_faktorial(n - 1)

class Hewan:
    def __init__(self, nama, umur):
        self.nama = nama
        self.umur = umur

    def bersuara(self):
        print(f"{self.nama} (umur {self.umur}) bersuara!")

# Main program
if __name__ == "__main__":
    print("Halo, Dunia!")

    # Hitung faktorial
    for i in range(1, 6):
        print(f"{i}! = {hitung_faktorial(i)}")

    # Buat objek
    kucing = Hewan("Kucing", 2)
    kucing.bersuara()`,
};

const ERROR_SAMPLES = [
  `Exception in thread "main" java.lang.NullPointerException
\tat Main.main(Main.java:8)
Caused by: Cannot invoke "String.length()" because "str" is null`,
  `Main.java:15: error: ';' expected
        System.out.println("Hello")
                                   ^
1 error`,
  `Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 5 out of bounds for length 5
\tat Main.main(Main.java:10)`,
];

export default function AiDemoPage() {
  const [code, setCode] = useState(SAMPLE_CODES.java);
  const [language, setLanguage] = useState("java");
  const [cursorLine, setCursorLine] = useState(0);
  const [activeTab, setActiveTab] = useState("chat");
  const [errorBanner, setErrorBanner] = useState(null);

  const handleEditorMount = useCallback((editor) => {
    editor.onDidChangeCursorPosition((e) => {
      setCursorLine(e.position.lineNumber - 1);
    });
  }, []);

  function switchLanguage(lang) {
    setLanguage(lang);
    setCode(SAMPLE_CODES[lang] || SAMPLE_CODES.java);
  }

  function injectError() {
    const err = ERROR_SAMPLES[Math.floor(Math.random() * ERROR_SAMPLES.length)];
    setErrorBanner(err);
    setActiveTab("error");
  }

  return (
    <div style={s.page}>
      <style>{CSS}</style>

      {/* ── Top Bar ── */}
      <div style={s.topBar}>
        <div style={s.brand}>
          <div style={s.brandIcon}>🤖</div>
          <div>
            <div style={s.brandName}>AI Feedback Studio</div>
            <div style={s.brandSub}>3 mode AI · Error · Inline · Chat</div>
          </div>
        </div>

        <div style={s.controls}>
          {/* Language switcher */}
          <div style={s.controlGroup}>
            <span style={s.controlLabel}>Bahasa:</span>
            {["java","python"].map((lang) => (
              <button
                key={lang}
                className={`ctrl-btn ${language === lang ? "ctrl-btn-active" : ""}`}
                onClick={() => switchLanguage(lang)}
              >
                {lang === "java" ? "☕ Java" : "🐍 Python"}
              </button>
            ))}
          </div>

          {/* Tab switcher */}
          <div style={s.controlGroup}>
            <span style={s.controlLabel}>Mode AI:</span>
            {[
              { id:"error", label:"🔴 Error" },
              { id:"inline", label:"🟣 Inline" },
              { id:"chat", label:"🟢 Chat" },
            ].map(({ id, label }) => (
              <button
                key={id}
                className={`ctrl-btn ${activeTab === id ? "ctrl-btn-active" : ""}`}
                onClick={() => setActiveTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <button className="ctrl-btn ctrl-btn-red" onClick={injectError}>
            ⚡ Simulasi Error
          </button>
        </div>
      </div>

      {/* ── Main Split ── */}
      <div style={s.main}>
        {/* Editor Column */}
        <div style={s.editorCol}>
          {/* Editor header */}
          <div style={s.editorHeader}>
            <div style={s.dots}>
              <span style={{ ...s.dot, background:"#ef4444" }} />
              <span style={{ ...s.dot, background:"#f59e0b" }} />
              <span style={{ ...s.dot, background:"#22c55e" }} />
            </div>
            <span style={s.filename}>Main.{language === "java" ? "java" : "py"}</span>
            <div style={s.editorMeta}>
              <span>Ln {cursorLine + 1}</span>
              <span>{language.toUpperCase()}</span>
              <span>{code.split("\n").length} lines</span>
            </div>
          </div>

          {/* Error banner */}
          {errorBanner && (
            <div style={s.errBanner}>
              <div style={s.errIcon}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <span>Compile Error</span>
              </div>
              <code style={s.errCode}>{errorBanner}</code>
              <button style={s.errClose} onClick={() => setErrorBanner(null)}>✕</button>
            </div>
          )}

          {/* Monaco */}
          <div style={{ flex:1, overflow:"hidden" }}>
            <MonacoEditor
              height="100%"
              language={language}
              theme="vs-dark"
              value={code}
              onChange={(v) => setCode(v || "")}
              onMount={handleEditorMount}
              options={{
                fontSize: 13,
                fontFamily: "'JetBrains Mono','Fira Code',monospace",
                fontLigatures: true,
                lineNumbers: "on",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap: "on",
                padding: { top:16, bottom:16 },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                renderLineHighlight: "all",
                bracketPairColorization: { enabled: true },
              }}
            />
          </div>

          {/* Status bar */}
          <div style={s.statusBar}>
            <span style={s.statusBadge}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="#22c55e"><circle cx="12" cy="12" r="10"/></svg>
              AI Ready
            </span>
            <span style={s.statusItem}>Cursor: Ln {cursorLine + 1}</span>
            <span style={s.statusItem}>{language === "java" ? "Java" : "Python"}</span>
            <span style={s.statusItem}>{code.split("\n").length} baris</span>
          </div>
        </div>

        {/* Divider */}
        <div style={s.divider} />

        {/* AI Panel Column */}
        <div style={s.panelCol}>
          <AiFeedbackPanel
            code={code}
            cursorLine={cursorLine}
            language={language}
            defaultTab={activeTab}
            key={`${activeTab}-${language}`}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = {
  page: {
    display:"flex", flexDirection:"column",
    height:"100vh", background:"#090d16",
    overflow:"hidden",
    fontFamily:"-apple-system,BlinkMacSystemFont,'Inter',sans-serif",
  },
  topBar: {
    display:"flex", alignItems:"center", justifyContent:"space-between",
    padding:"0 16px", height:52,
    background:"linear-gradient(135deg,#0d1117 0%,#111827 100%)",
    borderBottom:"1px solid rgba(255,255,255,0.07)",
    flexShrink:0, gap:16,
  },
  brand: { display:"flex", alignItems:"center", gap:10, flexShrink:0 },
  brandIcon: {
    width:34, height:34, borderRadius:9,
    background:"linear-gradient(135deg,#667eea,#764ba2)",
    display:"flex", alignItems:"center", justifyContent:"center",
    fontSize:18,
  },
  brandName: { fontSize:14, fontWeight:800, color:"#e2e8f0" },
  brandSub:  { fontSize:10, color:"#475569", letterSpacing:"0.3px" },
  controls: { display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" },
  controlGroup: { display:"flex", alignItems:"center", gap:5 },
  controlLabel: { fontSize:11, color:"#475569", marginRight:2, fontWeight:600 },
  main: { display:"flex", flex:1, overflow:"hidden" },
  editorCol: {
    flex:"1 1 0", display:"flex", flexDirection:"column",
    overflow:"hidden", minWidth:0,
  },
  editorHeader: {
    display:"flex", alignItems:"center", gap:10,
    padding:"8px 14px",
    background:"#0d1117",
    borderBottom:"1px solid rgba(255,255,255,0.06)",
    flexShrink:0,
  },
  dots: { display:"flex", gap:5 },
  dot:  { width:10, height:10, borderRadius:"50%", display:"block" },
  filename: { fontSize:12, color:"#94a3b8", fontFamily:"'JetBrains Mono',monospace", flex:1 },
  editorMeta: {
    display:"flex", gap:12,
    fontSize:11, color:"#475569",
  },
  errBanner: {
    display:"flex", alignItems:"flex-start", gap:10,
    padding:"9px 14px",
    background:"rgba(239,68,68,0.08)",
    borderBottom:"1px solid rgba(239,68,68,0.2)",
    flexShrink:0, position:"relative",
  },
  errIcon: {
    display:"flex", alignItems:"center", gap:5,
    fontSize:11, fontWeight:700, color:"#f87171",
    whiteSpace:"nowrap", flexShrink:0, paddingTop:1,
  },
  errCode: {
    fontSize:11, color:"#fca5a5",
    fontFamily:"'JetBrains Mono',monospace",
    lineHeight:1.5, flex:1, wordBreak:"break-all",
    whiteSpace:"pre-wrap",
  },
  errClose: {
    position:"absolute", top:6, right:10,
    background:"none", border:"none", color:"#64748b",
    cursor:"pointer", fontSize:13, padding:"0 4px",
  },
  statusBar: {
    display:"flex", alignItems:"center", gap:12,
    padding:"5px 14px",
    background:"#0d1117",
    borderTop:"1px solid rgba(255,255,255,0.05)",
    flexShrink:0, fontSize:11, color:"#475569",
  },
  statusBadge: {
    display:"flex", alignItems:"center", gap:5,
    color:"#22c55e", fontWeight:600,
  },
  statusItem: { color:"#475569" },
  divider: {
    width:1,
    background:"rgba(255,255,255,0.06)",
    flexShrink:0,
  },
  panelCol: {
    width:370, flexShrink:0,
    overflow:"hidden",
  },
};

const CSS = `
  @keyframes spin { to { transform: rotate(360deg); } }
  .ctrl-btn {
    padding: 5px 12px;
    border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.09);
    background: rgba(255,255,255,0.05);
    color: #64748b;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
    font-family: inherit;
  }
  .ctrl-btn:hover { background: rgba(255,255,255,0.09); color: #94a3b8; }
  .ctrl-btn-active { background: rgba(139,92,246,0.18); color: #a78bfa; border-color: rgba(139,92,246,0.35); }
  .ctrl-btn-red { background: rgba(239,68,68,0.12); color: #f87171; border-color: rgba(239,68,68,0.25); }
  .ctrl-btn-red:hover { background: rgba(239,68,68,0.22); }
`;
