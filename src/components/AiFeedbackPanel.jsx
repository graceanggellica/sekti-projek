"use client";

// src/components/AiFeedbackPanel.jsx
import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useWorkspaceEditorContext } from "./dashboard/workspace/editor/WorkspaceEditorProvider";
import { CustomAILogo } from "./dashboard/workspace/editor/CustomAILogo";
import { IconRobot } from "@tabler/icons-react";
import { useUser } from "../hooks/useUser";

// ─── Icons (inline SVG, no extra deps needed) ──────────────────────────────
const BotIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <path d="M12 11V7" /><circle cx="12" cy="5" r="2" />
    <path d="M8 15h.01M16 15h.01M8 19h8" />
  </svg>
);
const AlertIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
const ChatIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
  </svg>
);
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);
const SpinnerIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="ai-spinner">
    <circle cx="12" cy="12" r="10" strokeOpacity="0.3" />
    <path d="M12 2a10 10 0 0110 10" />
  </svg>
);
const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const RefreshIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
  </svg>
);
const MagicIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 4V2" /><path d="M15 16v-2" /><path d="M8 9h2" /><path d="M20 9h2" /><path d="M17.8 11.8 19 13" /><path d="M15 9l-2.28 5.03a1.7 1.7 0 0 1-3.44 0L7 9l5.03-2.28a1.7 1.7 0 0 1 5.02 0L15 9z" />
  </svg>
);
const HistoryIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />
  </svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const CameraIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

// ─── Markdown renderer ──────────────────────────────────────────────────────
function MdContent({ content, onApplyCode }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        code({ inline, className, children, ...props }) {
          const codeString = String(children).replace(/\n$/, "");
          if (inline) {
            return <code className="ai-code-inline" {...props}>{children}</code>;
          }
          return (
            <div className="ai-code-block-wrapper">
              <pre className="ai-code-block"><code>{children}</code></pre>
              {onApplyCode && codeString.length > 5 && (
                <button
                  className="ai-apply-code-btn"
                  onClick={() => onApplyCode(codeString)}
                  title="Terapkan kode ini ke editor"
                >
                  <MagicIcon /> Terapkan ke Editor
                </button>
              )}
            </div>
          );
        },
        p: ({ children }) => <div className="ai-md-p">{children}</div>,
        ul: ({ children }) => <ul className="ai-md-ul">{children}</ul>,
        ol: ({ children }) => <ol className="ai-md-ol">{children}</ol>,
        li: ({ children }) => <li className="ai-md-li">{children}</li>,
        h1: ({ children }) => <h1 className="ai-md-h">{children}</h1>,
        h2: ({ children }) => <h2 className="ai-md-h ai-md-h2">{children}</h2>,
        h3: ({ children }) => <h3 className="ai-md-h ai-md-h3">{children}</h3>,
        strong: ({ children }) => <strong className="ai-md-strong">{children}</strong>,
        blockquote: ({ children }) => <blockquote className="ai-md-blockquote">{children}</blockquote>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// ─── Conversational Chat Tab ────────────────────────────────────────────────
function ConversationalChat({ language, code, user: propUser, cursorLine }) {
  const context = useWorkspaceEditorContext();
  const contextAvailable = !!context;

  const {
    user: contextUser,
    conversation: contextConversation = [],
    isAiLoading: contextLoading = false,
    getAiAssistance,
    handleNewChat,
    sessions = [],
    loadSession,
    activeSessionId,
    showConfirmation,
    applyCodeChange,
    proposeCodeChange,
    isSessionLoading,
    setAiActiveTab
  } = context || {};

  const { user: hookUser } = useUser();
  const user = propUser || contextUser || hookUser;

  const [localMessages, setLocalMessages] = useState([]);
  const [localLoading, setLocalLoading] = useState(false);
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const [imagePreviews, setImagePreviews] = useState([]);
  const [imagesBase64, setImagesBase64] = useState([]);
  const [activeLightboxImage, setActiveLightboxImage] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const imageFiles = files.filter(f => f.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      alert("Format file harus berupa gambar!");
      return;
    }

    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        setImagesBase64(prev => [...prev, base64]);
        setImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItems = items.filter(item => item.type.startsWith("image/"));
    
    if (imageItems.length === 0) return;

    // Prevent pasting raw image path text representation into the input
    e.preventDefault();

    imageItems.forEach(item => {
      const file = item.getAsFile();
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result.split(",")[1];
        setImagesBase64(prev => [...prev, base64]);
        setImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImagesBase64(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const clearImages = () => {
    setImagesBase64([]);
    setImagePreviews([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const isAiLoading = contextAvailable ? contextLoading : localLoading;
  const conversation = contextAvailable ? contextConversation : localMessages;

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isAiLoading]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if ((!text && (!imagesBase64 || imagesBase64.length === 0)) || isAiLoading) return;
    
    setInput("");
    const imgsToSend = imagesBase64;
    const previewsToSend = imagePreviews;
    clearImages();

    if (contextAvailable && getAiAssistance) {
      await getAiAssistance(text, null, imgsToSend);
    } else {
      // Fallback for non-workspace usage (demo page)
      setLocalLoading(true);
      const userMsg = { role: "user", content: text, images: previewsToSend };
      const newMessages = [...conversation, userMsg];
      setLocalMessages(newMessages);

      try {
        const res = await fetch("/api/ai/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "chat",
            code,
            cursorLine: cursorLine + 1, // Convert to 1-indexed for AI
            question: text,
            images: imgsToSend,
            history: newMessages.map(({ role, content, image, images }) => ({ role, content, image, images })),
            language,
          }),
        });
        const data = await res.json();
        setLocalMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.response || data.error || "Maaf, terjadi kesalahan." },
        ]);
      } catch {
        setLocalMessages((prev) => [
          ...prev,
          { role: "assistant", content: "⚠️ Gagal menghubungi server AI. Coba lagi ya!" },
        ]);
      } finally {
        setLocalLoading(false);
      }
    }
  }

  function onNewChat() {
    if (contextAvailable && handleNewChat) {
      handleNewChat();
    } else {
      setLocalMessages([]);
    }
    setShowHistory(false);
  }

  // Initial welcome message if conversation is empty
  const messages = conversation.length > 0 ? conversation : [
    {
      role: "assistant",
      content: `Halo! 👋 Saya adalah AI tutor untuk pemrograman **${language}**. 

Apa yang ingin kamu tanyakan hari ini?`,
    },
  ];

  return (
    <div className="ai-tab-content ai-chat-layout">
      <div className="ai-chat-header">
        <div className="ai-chat-header-left">
          <button className="ai-history-toggle-btn" onClick={() => setShowHistory(!showHistory)} title="Riwayat Chat">
            <HistoryIcon />
          </button>
          <button className="ai-new-chat-btn" onClick={onNewChat} title="Mulai Chat Baru">
            <PlusIcon /> Chat Baru
          </button>
        </div>
        <div className="ai-chat-status" style={{ display: 'none' }}>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {/* Badge Konteks (Minimalis) */}
            <span className="ai-context-badge-mini" title="MCP Context: AI mengenal profil &amp; tingkat kemampuan Anda.">
              ✨
            </span>

            {/* Badge Memori (Minimalis) */}
            {(activeSessionId || messages.length > 1) && (
              <span className="ai-memory-badge-mini" title="MCP Memory: AI mengingat riwayat percakapan Anda.">
                <MagicIcon />
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="ai-chat-main-container">
        {/* History Sidebar */}
        <div className={`ai-chat-history ${showHistory ? "ai-history-open" : ""}`}>
          <div className="ai-history-header">
            <span>Riwayat Percakapan</span>
            <button className="ai-history-close" onClick={() => setShowHistory(false)}><CloseIcon /></button>
          </div>
          <div className="ai-history-list">
            {sessions.length === 0 ? (
              <div className="ai-history-empty">Belum ada riwayat</div>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.id}
                  className={`ai-history-item ${activeSessionId === s.id ? "ai-history-item-active" : ""}`}
                  onClick={() => {
                    loadSession?.(s.id);
                    setShowHistory(false);
                    if (setAiActiveTab) setAiActiveTab("chat");
                  }}
                >
                  <div className="ai-history-item-title">{s.title || "Percakapan Tanpa Judul"}</div>
                  <div className="ai-history-item-date">
                    {new Date(s.updated_at).toLocaleDateString()} {new Date(s.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="ai-chat-messages">
          {isSessionLoading ? (
            <div className="ai-history-loading-overlay">
              <SpinnerIcon /> <span>Memuat percakapan...</span>
            </div>
          ) : messages.map((msg, i) => (
            <div key={i} className={`ai-msg ai-msg-${msg.role}`}>
              {msg.role === "assistant" && (
                <div className="ai-msg-avatar">
                  <CustomAILogo size={20} />
                </div>
              )}
              <div className="ai-msg-bubble">
                {msg.role === "assistant" ? (
                  <MdContent
                    content={msg.content}
                    onApplyCode={proposeCodeChange ? (newCode) => {
                      proposeCodeChange(newCode);
                    } : null}
                  />
                ) : (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {msg.image && (
                      <div 
                        className="ai-msg-image-preview" 
                        style={{ marginBottom: "8px", overflow: "hidden", borderRadius: "8px", cursor: "pointer" }}
                        onClick={() => {
                          const src = msg.image.startsWith('data:') ? msg.image : `data:image/jpeg;base64,${msg.image}`;
                          setActiveLightboxImage(src);
                        }}
                      >
                        <img 
                          src={msg.image.startsWith('data:') ? msg.image : `data:image/jpeg;base64,${msg.image}`} 
                          alt="Attached" 
                          style={{
                            maxWidth: "100%",
                            maxHeight: "150px",
                            borderRadius: "8px",
                            objectFit: "contain",
                            border: "1px solid rgba(255, 255, 255, 0.2)"
                          }} 
                        />
                      </div>
                    )}

                    {msg.images && msg.images.length > 0 && (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
                        {msg.images.map((img, idx) => {
                          const src = img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`;
                          return (
                            <div 
                              key={idx} 
                              style={{ overflow: "hidden", borderRadius: "6px", cursor: "pointer", width: msg.images.length === 1 ? "100%" : "60px", height: msg.images.length === 1 ? "auto" : "60px" }}
                              onClick={() => setActiveLightboxImage(src)}
                            >
                              <img 
                                src={src} 
                                alt={`Attached ${idx + 1}`} 
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  borderRadius: "6px",
                                  objectFit: "cover",
                                  border: "1px solid rgba(255, 255, 255, 0.2)"
                                }} 
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <span>{msg.content}</span>
                  </div>
                )}
                <div style={{ textAlign: "right", marginTop: "4px", fontSize: "10px", color: msg.role === "user" ? "#cbd5e1" : "#94a3b8", fontWeight: 500 }}>
                  10:30
                </div>
              </div>
              {msg.role === "user" && (
                <div className="ai-msg-avatar ai-msg-avatar-user" style={{ overflow: 'hidden', fontWeight: 700, fontSize: '12px' }}>
                  {user?.avatarDataUrl ? (
                    <img
                      src={user.avatarDataUrl}
                      alt="Me"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span>
                      {(user?.full_name || user?.name || user?.user_metadata?.name || "User")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}

          {!isSessionLoading && isAiLoading && (
            <div className="ai-msg ai-msg-assistant">
              <div className="ai-msg-avatar"><CustomAILogo size={20} /></div>
              <div className="ai-msg-bubble ai-typing">
                <div className="ai-typing-dots">
                  <span /><span /><span />
                </div>
                <div className="ai-loading-context-text">AI sedang memproses konteks & riwayat...</div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="ai-chat-input-wrapper">
        {imagePreviews.length > 0 && (
          <div className="ai-chat-image-preview-container">
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {imagePreviews.map((preview, idx) => (
                <div 
                  key={idx} 
                  style={{ position: "relative", display: "inline-block", width: "44px", height: "44px", flexShrink: 0, cursor: "pointer" }}
                  onClick={() => setActiveLightboxImage(preview)}
                >
                  <img
                    src={preview}
                    alt={`Preview Attachment ${idx + 1}`}
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "6px",
                      objectFit: "cover",
                      border: "1px solid rgba(255, 255, 255, 0.15)"
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(idx);
                    }}
                    style={{
                      position: "absolute",
                      top: "-6px",
                      right: "-6px",
                      width: "16px",
                      height: "16px",
                      borderRadius: "50%",
                      background: "#ef4444",
                      color: "white",
                      border: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      fontSize: "10px",
                      fontWeight: "bold",
                      lineHeight: 1,
                      boxShadow: "0 1px 3px rgba(0,0,0,0.3)"
                    }}
                    title="Hapus gambar"
                  >
                    &times;
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "2px", textAlign: "left" }}>
              <span className="ai-preview-title">Gambar terlampir ({imagePreviews.length})</span>
              <span className="ai-preview-subtitle">Siap dikirim. Klik untuk memperbesar</span>
            </div>
          </div>
        )}

        <form 
          onSubmit={handleSend} 
          className={`ai-chat-input-area ${imagePreviews.length > 0 ? "ai-chat-input-attached" : ""}`} 
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            multiple
            style={{ display: "none" }}
          />
          <button
            type="button"
            onClick={triggerFileInput}
            className="ai-attachment-btn"
            disabled={isAiLoading}
            title="Unggah Gambar"
          >
            <CameraIcon />
          </button>

          <input
            ref={inputRef}
            type="text"
            className="ai-chat-input"
            placeholder="Tanyakan sesuatu..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={handlePaste}
            disabled={isAiLoading}
          />
          <button 
            type="submit" 
            className="ai-send-btn" 
            disabled={isAiLoading || (!input.trim() && imagesBase64.length === 0)}
          >
            <SendIcon />
          </button>
        </form>
      </div>

      {/* Lightbox Modal */}
      {activeLightboxImage && (
        <div 
          className="ai-lightbox"
          onClick={() => setActiveLightboxImage(null)}
        >
          <div className="ai-lightbox-content" onClick={(e) => e.stopPropagation()}>
            <img src={activeLightboxImage} alt="Enlarged Preview" />
            <button 
              className="ai-lightbox-close" 
              onClick={() => setActiveLightboxImage(null)}
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Panel Component ────────────────────────────────────────────────────
// ─── Error Feedback / Analysis Tab ──────────────────────────────────────────
function ErrorSupport({
  errorInput,
  setErrorInput,
  analysis,
  setAnalysis,
  isLoading,
  setIsLoading,
  code,
  language,
  initialError
}) {
  useEffect(() => {
    if (initialError && initialError !== errorInput) {
      setErrorInput(initialError);
      handleAnalyze(initialError);
    }
  }, [initialError]);

  async function handleAnalyze(textToAnalyze) {
    const errorText = textToAnalyze || errorInput;
    if (!errorText.trim()) return;

    setIsLoading(true);
    setAnalysis("");
    try {
      const res = await fetch("/api/ai/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "output",
          code,
          errorMessage: errorText,
          language,
        }),
      });
      const data = await res.json();
      setAnalysis(data.response || data.error || "Gagal mendapatkan analisa.");
    } catch {
      setAnalysis("⚠️ Terjadi kesalahan koneksi saat menganalisa.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="ai-tab-content">
      {/* Input Section - Collapsed if analysis exists */}
      {!analysis && !isLoading ? (
        <>
          <div className="ai-section-header">
            <div className="ai-badge ai-badge-red"><AlertIcon /> Error Feedback</div>
            <span className="ai-hint">Paste error compile/runtime-mu di sini</span>
          </div>

          <div className="ai-form">
            <div className="ai-textarea-wrapper">
              <textarea
                className="ai-textarea"
                placeholder="Paste code error-mu di sini untuk mendapatkan solusi..."
                value={errorInput}
                onChange={(e) => setErrorInput(e.target.value)}
              />
            </div>
            <button
              className="ai-btn ai-btn-blue"
              disabled={isLoading || !errorInput.trim()}
              onClick={() => handleAnalyze()}
            >
              {isLoading ? <SpinnerIcon /> : <CustomAILogo size={18} />} Analisa Error
            </button>
          </div>
        </>
      ) : (
        <div className="ai-result-container">
          <div className="ai-result-header">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div className="ai-badge ai-badge-red" style={{ padding: "2px 8px" }}><AlertIcon /> Analisis AI</div>
            </div>
            <button className="ai-reset-btn" onClick={() => { setAnalysis(""); setErrorInput(""); }}>
              <RefreshIcon /> Balik
            </button>
          </div>

          <div className="ai-error-input-preview">
            <span className="ai-preview-label">Error yang dianalisa:</span>
            <div className="ai-error-preview-text">{errorInput}</div>
          </div>

          <div className="ai-response-body">
            {isLoading ? (
              <div className="ai-loading-state">
                <SpinnerIcon /> <span>AI sedang menganalisa error...</span>
              </div>
            ) : (
              <MdContent content={analysis} />
            )}
          </div>
        </div>
      )}

      {!analysis && !isLoading && (
        <div className="ai-inline-tip">
          <strong>Tips:</strong> Klik tombol "Analisa Error" di bagian Output terminal untuk otomatis menganalisa pesan error yang muncul.
        </div>
      )}
    </div>
  );
}

// ─── Main Panel Component ────────────────────────────────────────────────────
export default function AiFeedbackPanel({
  user,
  code = "",
  cursorLine = 0,
  language = "java",
  onClose,
  defaultTab = "error",
  initialErrorMessage = "",
  isDark = false,
  hideTabSelector = false,
  hideHeader = false,
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  // Persisted state for Error mode
  const [errorInput, setErrorInput] = useState(initialErrorMessage);
  const [errorAnalysis, setErrorAnalysis] = useState("");
  const [isErrorLoading, setIsErrorLoading] = useState(false);

  useEffect(() => {
    if (defaultTab && defaultTab !== activeTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  const tabs = [
    { id: "error", label: "Error", Icon: AlertIcon, color: "red" },
    { id: "chat", label: "Chat AI", Icon: ChatIcon, color: "teal" },
  ];

  return (
    <div className="ai-panel">
      <style>{isDark ? AI_PANEL_STYLES_DARK : AI_PANEL_STYLES_LIGHT}</style>

      {/* Panel Header */}
      {!hideHeader && (
        <div className="ai-panel-header">
          <div className="ai-panel-title">
            <div className="ai-panel-icon" style={{ background: 'transparent', boxShadow: 'none' }}>
              <CustomAILogo size={32} />
            </div>
            <span>AI Feedback</span>
            <span className="ai-panel-subtitle">2 mode bantuan</span>
          </div>
          {onClose && (
            <button className="ai-close-btn" onClick={onClose} aria-label="Tutup panel">
              <CloseIcon />
            </button>
          )}
        </div>
      )}

      {/* Tab Bar */}
      {!hideTabSelector && (
        <div className="ai-tab-bar">
          {tabs.map(({ id, label, Icon, color }) => (
            <button
              key={id}
              className={`ai-tab-btn ai-tab-${color} ${activeTab === id ? "ai-tab-active" : ""}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Tab Content */}
      <div className="ai-panel-body">
        {activeTab === "error" && (
          <ErrorSupport
            errorInput={errorInput}
            setErrorInput={setErrorInput}
            analysis={errorAnalysis}
            setAnalysis={setErrorAnalysis}
            isLoading={isErrorLoading}
            setIsLoading={setIsErrorLoading}
            code={code}
            language={language}
            initialError={initialErrorMessage}
          />
        )}
        {activeTab === "chat" && (
          <ConversationalChat 
            language={language} 
            code={code} 
            user={user}
            cursorLine={cursorLine}
          />
        )}
      </div>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const AI_PANEL_STYLES_LIGHT = `
  /* === PANEL BASE === */
  .ai-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: transparent;
    border-radius: 12px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
    font-size: 13px;
    border: none;
    box-shadow: none;
  }

  /* === HEADER === */
  .ai-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
  }
  .ai-panel-title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #0f172a;
    font-weight: 700;
    font-size: 14px;
    letter-spacing: 0.3px;
  }
  .ai-panel-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px; height: 32px;
    border-radius: 10px;
    color: white;
  }
  .ai-panel-subtitle {
    font-size: 10px;
    color: #475569;
    font-weight: 500;
    background: #e2e8f0;
    padding: 2px 8px;
    border-radius: 20px;
    letter-spacing: 0.5px;
  }
  .ai-close-btn {
    display: flex; align-items: center; justify-content: center;
    width: 28px; height: 28px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    color: #64748b;
    cursor: pointer;
    transition: all 0.15s;
  }
  .ai-close-btn:hover { background: #fee2e2; color: #ef4444; border-color: #fca5a5; }

  /* === TAB BAR === */
  .ai-tab-bar {
    display: flex;
    gap: 4px;
    padding: 10px 12px;
    background: #f1f5f9;
    border-bottom: 1px solid #e2e8f0;
  }
  .ai-tab-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    flex: 1;
    justify-content: center;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #64748b;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    letter-spacing: 0.2px;
  }
  .ai-tab-btn:hover { background: #f8fafc; color: #475569; }

  .ai-tab-red.ai-tab-active    { background: #eff6ff; color: #3b82f6; border-color: #93c5fd; }
  .ai-tab-purple.ai-tab-active { background: #eff6ff; color: #3b82f6; border-color: #93c5fd; }
  .ai-tab-teal.ai-tab-active   { background: #ecfeff; color: #0891b2; border-color: #67e8f9; }

  /* === MCP BADGES (MINI) === */
  .ai-memory-badge-mini {
    background: #e0e7ff;
    color: #4338ca;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #c7d2fe;
    cursor: default;
    transition: all 0.2s;
  }
  .ai-context-badge-mini {
    background: #f0fdf4;
    font-size: 11px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #bbf7d0;
    cursor: default;
    transition: all 0.2s;
  }
  .ai-memory-badge-mini:hover { background: #c7d2fe; transform: scale(1.1); }
  .ai-context-badge-mini:hover { background: #bbf7d0; transform: scale(1.1); }
  .ai-loading-context-text {
    font-size: 9px;
    color: #94a3b8;
    margin-top: 4px;
    font-weight: 500;
    font-style: italic;
  }
  .ai-typing-dots { display: flex; gap: 4px; }
  
  .ai-history-loading-overlay {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: #94a3b8;
    gap: 12px;
    font-weight: 600;
  }
  .ai-history-loading-overlay svg {
    width: 32px;
    height: 32px;
    color: #6366f1;
    animation: ai-spin 1s linear infinite;
  }
  @keyframes ai-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* === PANEL BODY === */
  .ai-panel-body {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .ai-tab-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    overflow-y: auto;
    height: 100%;
    box-sizing: border-box;
  }
  .ai-tab-content::-webkit-scrollbar { width: 4px; }
  .ai-tab-content::-webkit-scrollbar-track { background: transparent; }
  .ai-tab-content::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }

  /* === SECTION HEADER === */
  .ai-section-header {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .ai-badge {
    display: flex; align-items: center; gap: 5px;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.4px;
  }
  .ai-badge-red    { background: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; }
  .ai-badge-purple { background: #f3e8ff; color: #8b5cf6; border: 1px solid #d8b4fe; }
  .ai-badge-teal   { background: #ccfbf1; color: #0d9488; border: 1px solid #99f6e4; }
  .ai-hint {
    font-size: 11px;
    color: #64748b;
    padding: 3px 8px;
    background: #f1f5f9;
    border-radius: 10px;
  }

  /* === FORM === */
  .ai-form { display: flex; flex-direction: column; gap: 10px; }
  .ai-textarea-wrapper { position: relative; }
  .ai-textarea {
    width: 100%;
    background: #f8fafc;
    border: 1.5px solid #e2e8f0;
    border-radius: 10px;
    color: #0f172a;
    font-size: 13px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    padding: 12px 14px;
    resize: vertical;
    min-height: 120px;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    box-sizing: border-box;
  }
  .ai-textarea:focus { outline: none; border-color: #6366f1; background: #ffffff; box-shadow: 0 0 0 4px rgba(99,102,241,0.1); }
  .ai-textarea::placeholder { color: #94a3b8; }

  /* === BUTTONS === */
  .ai-btn {
    position: relative;
    overflow: hidden;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 10px 18px;
    border-radius: 12px;
    border: none;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    letter-spacing: 0.3px;
    z-index: 1;
  }
  .ai-btn::after {
    content: '';
    position: absolute;
    top: 0; left: -100%; width: 50%; height: 100%;
    background: linear-gradient(to right, transparent, rgba(255,255,255,0.3), transparent);
    transform: skewX(-20deg);
    transition: all 0.6s ease;
    z-index: -1;
  }
  .ai-btn:hover:not(:disabled)::after {
    left: 150%;
  }
  .ai-btn:disabled { 
    opacity: 0.6; 
    cursor: not-allowed; 
    filter: grayscale(40%); 
  }
  
  .ai-btn-blue { 
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
    color: white; 
    box-shadow: 0 4px 15px rgba(37, 99, 235, 0.3), inset 0 -2px 0 rgba(0,0,0,0.1); 
    border: 1px solid rgba(59, 130, 246, 0.3);
  }
  .ai-btn-blue:hover:not(:disabled) { 
    transform: translateY(-2px); 
    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.4), inset 0 -2px 0 rgba(0,0,0,0.1); 
  }
  
  .ai-btn-purple { 
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); 
    color: white; 
    box-shadow: 0 4px 15px rgba(37, 99, 235, 0.3), inset 0 -2px 0 rgba(0,0,0,0.1); 
    border: 1px solid rgba(59, 130, 246, 0.3);
  }
  .ai-btn-purple:hover:not(:disabled) { 
    transform: translateY(-2px); 
    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.4), inset 0 -2px 0 rgba(0,0,0,0.1); 
  }

  /* === RESULT CONTAINER === */
  .ai-result-container {
    background: rgba(255, 255, 255, 0.7);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.8);
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 8px 32px rgba(31, 38, 135, 0.04);
  }
  .ai-result-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 12px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
  }
  .ai-result-label { font-size: 11px; font-weight: 700; color: #475569; letter-spacing: 0.5px; text-transform: uppercase; }
  .ai-reset-btn {
    display: flex; align-items: center; gap: 5px;
    padding: 4px 10px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    color: #475569;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .ai-reset-btn:hover { background: #f1f5f9; color: #0f172a; }

  .ai-error-input-preview {
    display: flex; flex-direction: column; gap: 4px;
    padding: 8px 12px;
    border-bottom: 1px solid #e2e8f0;
  }
  .ai-preview-label { font-size: 10px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .ai-error-preview-text {
    font-family: 'JetBrains Mono', monospace;
    font-size: 11px;
    color: #ef4444;
    background: #fee2e2;
    padding: 4px 8px;
    border-radius: 4px;
    word-break: break-all;
  }

  .ai-response-body {
    padding: 12px;
    color: #334155;
    line-height: 1.7;
    overflow-y: auto;
    max-height: 320px;
  }
  .ai-response-compact { max-height: 200px; }
  .ai-response-body::-webkit-scrollbar { width: 3px; }
  .ai-response-body::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }

  .ai-loading-state {
    display: flex; align-items: center; gap: 8px;
    padding: 16px 12px;
    color: #64748b;
    font-size: 12px;
  }

  /* === INLINE INFO CARD === */
  .ai-inline-info-card {
    background: #f3e8ff;
    border: 1px solid #d8b4fe;
    border-radius: 8px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ai-inline-info-row { display: flex; align-items: center; gap: 8px; }
  .ai-info-label { font-size: 11px; color: #6b7280; font-weight: 500; width: 90px; flex-shrink: 0; }
  .ai-info-value { font-size: 12px; color: #7c3aed; font-weight: 700; font-family: 'JetBrains Mono', monospace; }

  .ai-inline-tip {
    font-size: 11px;
    color: #475569;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 8px 12px;
    line-height: 1.5;
  }

  /* === CHAT === */
  .ai-tab-content.ai-chat-layout {
    padding: 0;
    gap: 0;
    overflow: hidden;
    position: relative;
  }
  .ai-chat-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid rgba(0,0,0,0.04);
    background: transparent;
    flex-shrink: 0;
  }
  .ai-chat-header-left { display: flex; align-items: center; gap: 8px; }
  .ai-history-toggle-btn {
    display: flex; align-items: center; justify-content: center;
    width: 32px; height: 32px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    color: #6366f1;
    cursor: pointer;
    transition: all 0.2s;
  }
  .ai-history-toggle-btn:hover { background: #e0e7ff; color: #4f46e5; border-color: #c7d2fe; }

  .ai-new-chat-btn {
    display: flex; align-items: center; gap: 6px;
    padding: 6px 14px;
    background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
    border: none;
    border-radius: 8px;
    color: #ffffff;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);
  }
  .ai-new-chat-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 6px 14px rgba(99, 102, 241, 0.4);
  }
  
  .ai-chat-status {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: #0d9488;
    background: #ccfbf1;
    padding: 2px 8px;
    border-radius: 10px;
    letter-spacing: 0.5px;
  }

  .ai-chat-main-container {
    flex: 1;
    display: flex;
    overflow: hidden;
    position: relative;
  }

  /* History Sidebar Panel */
  .ai-chat-history {
    position: absolute;
    top: 0; left: 0; bottom: 0;
    width: 260px;
    background: #ffffff;
    border-right: 1px solid #e2e8f0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 10px 0 30px rgba(0,0,0,0.05);
  }
  .ai-history-open { transform: translateX(0); }
  
  .ai-history-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px;
    border-bottom: 1px solid #e2e8f0;
    font-weight: 700;
    font-size: 13px;
    color: #1e293b;
    background: #f8fafc;
  }
  .ai-history-close {
    background: none; border: none; color: #94a3b8; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
  }
  .ai-history-close:hover { color: #ef4444; }

  .ai-history-list {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ai-history-empty {
    padding: 20px;
    text-align: center;
    color: #94a3b8;
    font-style: italic;
    font-size: 12px;
  }

  .ai-history-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s;
  }
  .ai-history-item:hover { background: #f1f5f9; }
  .ai-history-item-active { 
    background: #f0fdfa; 
    border-color: #99f6e4; 
    box-shadow: 0 2px 6px rgba(13,148,136,0.05);
  }
  .ai-history-item-title {
    font-size: 13px;
    font-weight: 600;
    color: #334155;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ai-history-item-date {
    font-size: 10px;
    color: #94a3b8;
  }

  .ai-chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 16px 12px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    background: transparent;
    scroll-behavior: smooth;
  }
  .ai-chat-messages::-webkit-scrollbar { width: 4px; }
  .ai-chat-messages::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 4px; }

  .ai-msg {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    max-width: 100%;
  }
  .ai-msg-user { flex-direction: row-reverse; }
  .ai-msg-avatar {
    display: flex; align-items: center; justify-content: center;
    width: 28px; height: 28px; flex-shrink: 0;
    border-radius: 50%;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
  }
  .ai-msg-avatar-user {
    background: linear-gradient(135deg, #0f766e, #0d9488);
  }
  .ai-msg-bubble {
    padding: 10px 14px;
    border-radius: 14px;
    max-width: 75%;
    width: fit-content;
    font-size: 13px;
    line-height: 1.5;
    color: #1e293b;
    word-break: break-word;
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    position: relative;
  }
  .ai-msg-assistant .ai-msg-bubble {
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(8px);
    border: 1px solid #e2e8f0;
    border-left: 4px solid #8b5cf6;
    border-bottom-left-radius: 4px;
    color: #1e293b;
    box-shadow: 0 4px 12px rgba(139, 92, 246, 0.05);
  }
  .ai-msg-user .ai-msg-bubble {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    border: none;
    border-bottom-right-radius: 4px;
    color: white;
    text-align: left;
    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2);
  }

  /* Typing indicator */
  .ai-typing {
    display: flex; align-items: center; gap: 4px;
    padding: 12px 16px;
  }
  .ai-typing span {
    width: 6px; height: 6px;
    background: #94a3b8;
    border-radius: 50%;
    animation: ai-bounce 1.2s infinite;
  }
  .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
  .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes ai-bounce {
    0%,80%,100% { transform: translateY(0); opacity: 0.4; }
    40% { transform: translateY(-5px); opacity: 1; }
  }

  .ai-chat-input-wrapper {
    margin: 0 16px 16px 16px;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
  }
  .ai-chat-image-preview-container {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-bottom: none;
    border-top-left-radius: 18px;
    border-top-right-radius: 18px;
    position: relative;
    animation: ai-fade-in 0.2s ease-out;
  }
  .ai-chat-image-preview-container .ai-preview-title {
    font-size: 11px;
    font-weight: 600;
    color: #1e293b;
  }
  .ai-chat-image-preview-container .ai-preview-subtitle {
    font-size: 9px;
    color: #64748b;
  }
  .ai-chat-input-area {
    display: flex;
    gap: 8px;
    padding: 6px;
    margin: 0;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.03);
    flex-shrink: 0;
    transition: all 0.3s;
  }
  .ai-chat-input-area:focus-within {
    border-color: #a29bfe;
    box-shadow: 0 4px 20px rgba(162, 155, 254, 0.15);
  }
  .ai-chat-input-attached {
    border-top-left-radius: 0 !important;
    border-top-right-radius: 0 !important;
  }
  .ai-attachment-btn {
    background: none; border: none; color: #64748b; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    width: 36px; height: 36px; border-radius: 50%;
    transition: all 0.2s; flex-shrink: 0;
  }
  .ai-attachment-btn:hover:not(:disabled) {
    background: #f1f5f9;
    color: #4f46e5;
  }
  .ai-chat-input {
    flex: 1;
    background: transparent;
    border: none;
    color: #0f172a;
    font-size: 13px;
    padding: 8px 14px;
  }
  .ai-chat-input:focus {
    outline: none;
  }
  .ai-chat-input::placeholder { color: #94a3b8; }
  
  .ai-send-btn {
    position: relative;
    overflow: hidden;
    display: flex; align-items: center; justify-content: center;
    width: 38px; height: 38px; flex-shrink: 0;
    background: linear-gradient(135deg, #4f46e5 0%, #818cf8 100%);
    border: none;
    border-radius: 14px;
    color: white; cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 4px 10px rgba(79, 70, 229, 0.3);
    z-index: 1;
  }
  .ai-send-btn::after {
    content: '';
    position: absolute;
    top: 0; left: -100%; width: 50%; height: 100%;
    background: linear-gradient(to right, transparent, rgba(255,255,255,0.4), transparent);
    transform: skewX(-20deg);
    transition: all 0.6s ease;
    z-index: -1;
  }
  .ai-send-btn:hover:not(:disabled) { 
    transform: translateY(-2px); 
    box-shadow: 0 6px 15px rgba(108, 92, 231, 0.3), inset 0 -2px 0 rgba(0,0,0,0.1); 
  }
  .ai-send-btn:hover:not(:disabled)::after {
    left: 150%;
  }
  .ai-send-btn:disabled { 
    opacity: 0.6; cursor: not-allowed; filter: grayscale(50%); 
  }

  /* === INLINE SUCCESS NOTICE === */
  .ai-inline-success-notice {
    margin-top: 12px;
    padding: 16px;
    background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%);
    border: 1px solid #99f6e4;
    border-radius: 12px;
    text-align: center;
    animation: ai-fade-in 0.3s ease-out;
  }
  .ai-success-icon {
    font-size: 24px;
    margin-bottom: 8px;
  }
  .ai-inline-success-notice p {
    margin: 0 0 4px 0;
    color: #0d9488;
    font-weight: 600;
  }
  .ai-hint-small {
    font-size: 11px;
    color: #64748b;
  }

  @keyframes ai-fade-in {
    from { opacity: 0; transform: translateY(5px); }
    to { opacity: 1; transform: translateY(0); }
  }

  /* === MARKDOWN === */
  .ai-md-p { margin: 0 0 8px 0; }
  .ai-md-ul, .ai-md-ol { margin: 4px 0 8px 0; padding-left: 18px; }
  .ai-md-li { margin-bottom: 3px; }
  .ai-md-h { color: #0f172a; margin: 10px 0 6px; font-weight: 700; }
  .ai-md-h2 { font-size: 13px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .ai-md-h3 { font-size: 12px; color: #475569; }
  .ai-md-strong { color: #000000; font-weight: 700; }
  .ai-md-blockquote {
    border-left: 3px solid #d8b4fe;
    margin: 6px 0; padding: 6px 10px;
    background: #f3e8ff;
    border-radius: 0 6px 6px 0;
    color: #475569;
  }
  .ai-code-inline {
    background: #f1f5f9;
    border-radius: 4px;
    padding: 1px 5px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 11px;
    color: #b45309;
  }
  .ai-code-block {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 12px;
    overflow-x: auto;
    margin: 6px 0;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 11px;
    color: #0f172a;
    line-height: 1.6;
  }

  .ai-code-block-wrapper {
    position: relative;
    margin: 8px 0;
  }
  .ai-apply-code-btn {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    background: rgba(45, 212, 191, 0.1);
    border: 1px solid rgba(45, 212, 191, 0.3);
    border-radius: 6px;
    color: #0d9488;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    opacity: 0.1;
  }
  .ai-code-block-wrapper:hover .ai-apply-code-btn {
    opacity: 1;
    background: rgba(45, 212, 191, 0.15);
  }
  .ai-apply-code-btn:hover {
    background: #0d9488 !important;
    color: white !important;
    border-color: #0d9488;
    box-shadow: 0 4px 12px rgba(13, 148, 136, 0.2);
  }

  /* === SPINNER === */
  @keyframes ai-spin { to { transform: rotate(360deg); } }
  .ai-spinner { animation: ai-spin 0.8s linear infinite; }

  /* === LIGHTBOX === */
  .ai-lightbox {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(15, 17, 23, 0.85);
    backdrop-filter: blur(12px);
    display: flex; align-items: center; justify-content: center;
    z-index: 99999;
    animation: ai-fade-in 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ai-lightbox-content {
    position: relative;
    max-width: 90vw;
    max-height: 90vh;
    display: flex; align-items: center; justify-content: center;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    border: 1px solid rgba(255, 255, 255, 0.1);
  }
  .ai-lightbox-content img {
    max-width: 90vw;
    max-height: 90vh;
    object-fit: contain;
  }
  .ai-lightbox-close {
    position: absolute;
    top: 16px; right: 16px;
    width: 36px; height: 36px;
    border-radius: 50%;
    background: rgba(15, 17, 23, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: white;
    font-size: 20px;
    font-weight: bold;
    cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s;
    backdrop-filter: blur(4px);
  }
  .ai-lightbox-close:hover {
    background: rgba(239, 68, 68, 0.9);
    border-color: rgba(239, 68, 68, 0.9);
    transform: scale(1.05);
  }
`;

const AI_PANEL_STYLES_DARK = `
  .ai-panel { display: flex; flex-direction: column; height: 100%; background: #0f1117; border-radius: 12px; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif; font-size: 13px; border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04); }
  .ai-panel-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; background: linear-gradient(135deg, #1a1f2e 0%, #161b2b 100%); border-bottom: 1px solid rgba(255,255,255,0.07); }
  .ai-panel-title { display: flex; align-items: center; gap: 8px; color: #e2e8f0; font-weight: 700; font-size: 14px; letter-spacing: 0.3px; }
  .ai-panel-icon { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px; color: white; }
  .ai-panel-subtitle { font-size: 10px; color: #64748b; font-weight: 400; background: rgba(255,255,255,0.06); padding: 2px 8px; border-radius: 20px; letter-spacing: 0.5px; }
  .ai-close-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #64748b; cursor: pointer; transition: all 0.15s; }
  .ai-close-btn:hover { background: rgba(239,68,68,0.2); color: #ef4444; border-color: rgba(239,68,68,0.3); }
  .ai-tab-bar { display: flex; gap: 4px; padding: 10px 12px; background: #13171f; border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-tab-btn { display: flex; align-items: center; gap: 6px; flex: 1; justify-content: center; padding: 7px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.04); color: #64748b; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; letter-spacing: 0.2px; }
  .ai-tab-btn:hover { background: rgba(255,255,255,0.08); color: #94a3b8; }
  .ai-tab-red.ai-tab-active { background: rgba(239,68,68,0.15); color: #f87171; border-color: rgba(239,68,68,0.3); }
  .ai-tab-purple.ai-tab-active { background: rgba(139,92,246,0.15); color: #a78bfa; border-color: rgba(139,92,246,0.3); }
  .ai-tab-teal.ai-tab-active { background: rgba(20,184,166,0.15); color: #2dd4bf; border-color: rgba(20,184,166,0.3); }
  .ai-panel-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
  .ai-tab-content { display: flex; flex-direction: column; gap: 12px; padding: 14px; overflow-y: auto; height: 100%; box-sizing: border-box; }
  .ai-tab-content::-webkit-scrollbar { width: 4px; }
  .ai-tab-content::-webkit-scrollbar-track { background: transparent; }
  .ai-tab-content::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-section-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .ai-badge { display: flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 0.4px; }
  .ai-badge-red { background: rgba(239,68,68,0.15); color: #f87171; border: 1px solid rgba(239,68,68,0.25); }
  .ai-badge-purple { background: rgba(139,92,246,0.15); color: #a78bfa; border: 1px solid rgba(139,92,246,0.25); }
  .ai-badge-teal { background: rgba(20,184,166,0.15); color: #2dd4bf; border: 1px solid rgba(20,184,166,0.25); }
  .ai-hint { font-size: 11px; color: #475569; padding: 3px 8px; background: rgba(255,255,255,0.04); border-radius: 10px; }
  .ai-form { display: flex; flex-direction: column; gap: 10px; }
  .ai-textarea-wrapper { position: relative; }
  .ai-textarea { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #e2e8f0; font-size: 12px; font-family: 'JetBrains Mono', 'Fira Code', monospace; padding: 10px 12px; resize: vertical; min-height: 100px; transition: border-color 0.2s; box-sizing: border-box; }
  .ai-textarea:focus { outline: none; border-color: rgba(239,68,68,0.5); background: rgba(255,255,255,0.06); }
  .ai-textarea::placeholder { color: #374151; }
  .ai-btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 9px 16px; border-radius: 8px; border: none; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; letter-spacing: 0.2px; }
  .ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .ai-btn-red { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; box-shadow: 0 4px 12px rgba(239,68,68,0.3); }
  .ai-btn-red:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(239,68,68,0.4); }
  .ai-btn-purple { background: linear-gradient(135deg, #8b5cf6, #7c3aed); color: white; box-shadow: 0 4px 12px rgba(139,92,246,0.3); }
  .ai-btn-purple:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(139,92,246,0.4); }
  .ai-result-container { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; overflow: hidden; }
  .ai-result-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-result-label { font-size: 11px; font-weight: 700; color: #94a3b8; letter-spacing: 0.5px; text-transform: uppercase; }
  .ai-reset-btn { display: flex; align-items: center; gap: 5px; padding: 4px 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; color: #64748b; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
  .ai-reset-btn:hover { background: rgba(255,255,255,0.1); color: #94a3b8; }
  .ai-error-input-preview { display: flex; flex-direction: column; gap: 4px; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-preview-label { font-size: 10px; color: #475569; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .ai-error-preview-text { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #fca5a5; background: rgba(239,68,68,0.08); padding: 4px 8px; border-radius: 4px; word-break: break-all; }
  .ai-response-body { padding: 12px; color: #cbd5e1; line-height: 1.7; overflow-y: auto; max-height: 800px; }
  .ai-response-compact { max-height: 200px; }
  .ai-response-body::-webkit-scrollbar { width: 3px; }
  .ai-response-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-loading-state { display: flex; align-items: center; gap: 8px; padding: 16px 12px; color: #64748b; font-size: 12px; }
  .ai-inline-info-card { background: rgba(139,92,246,0.06); border: 1px solid rgba(139,92,246,0.15); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .ai-inline-info-row { display: flex; align-items: center; gap: 8px; }
  .ai-info-label { font-size: 11px; color: #64748b; font-weight: 500; width: 90px; flex-shrink: 0; }
  .ai-info-value { font-size: 12px; color: #a78bfa; font-weight: 600; font-family: 'JetBrains Mono', monospace; }
  .ai-inline-tip { font-size: 11px; color: #475569; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 8px 12px; line-height: 1.5; }
  .ai-chat-layout { padding: 0; gap: 0; }
  .ai-chat-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.06); flex-shrink: 0; }
  .ai-chat-messages { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 12px; scroll-behavior: smooth; }
  .ai-chat-messages::-webkit-scrollbar { width: 4px; }
  .ai-chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-msg { display: flex; align-items: flex-end; gap: 8px; max-width: 100%; }
  .ai-msg-user { flex-direction: row-reverse; }
  .ai-msg-avatar { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex-shrink: 0; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2); color: white; }
  .ai-msg-avatar-user { background: linear-gradient(135deg, #0f766e, #0d9488); }
  .ai-msg-bubble { padding: 10px 13px; border-radius: 12px; max-width: 75%; width: fit-content; font-size: 12px; line-height: 1.6; color: #e2e8f0; word-break: break-word; }
  .ai-msg-assistant .ai-msg-bubble { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-bottom-left-radius: 4px; }
  .ai-msg-user .ai-msg-bubble { background: linear-gradient(135deg, rgba(20,184,166,0.25), rgba(6,182,212,0.2)); border: 1px solid rgba(20,184,166,0.2); border-bottom-right-radius: 4px; color: #e2e8f0; text-align: left; }
  .ai-typing { display: flex; align-items: center; gap: 4px; padding: 12px 16px; }
  .ai-typing span { width: 6px; height: 6px; background: #64748b; border-radius: 50%; animation: ai-bounce 1.2s infinite; }
  .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
  .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes ai-bounce { 0%,80%,100% { transform: translateY(0); opacity: 0.4; } 40% { transform: translateY(-5px); opacity: 1; } }
  .ai-chat-input-wrapper { margin: 0 14px 16px 14px; display: flex; flex-direction: column; flex-shrink: 0; }
  .ai-chat-image-preview-container { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.07); border-bottom: none; border-top-left-radius: 12px; border-top-right-radius: 12px; position: relative; animation: ai-fade-in 0.2s ease-out; }
  .ai-chat-image-preview-container .ai-preview-title { font-size: 11px; font-weight: 600; color: #cbd5e1; }
  .ai-chat-image-preview-container .ai-preview-subtitle { font-size: 9px; color: #94a3b8; }
  .ai-chat-input-area { display: flex; gap: 8px; padding: 10px; margin: 0; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; flex-shrink: 0; }
  .ai-chat-input-attached { border-top-left-radius: 0 !important; border-top-right-radius: 0 !important; }
  .ai-attachment-btn { background: none; border: none; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; transition: all 0.2s; flex-shrink: 0; }
  .ai-attachment-btn:hover:not(:disabled) { background: rgba(255,255,255,0.06); color: #2dd4bf; }
  .ai-chat-input { flex: 1; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #e2e8f0; font-size: 12px; padding: 8px 12px; transition: border-color 0.2s; }
  .ai-chat-input:focus { outline: none; border-color: rgba(20,184,166,0.5); background: rgba(255,255,255,0.08); }
  .ai-chat-input::placeholder { color: #374151; }
  .ai-send-btn { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; flex-shrink: 0; background: linear-gradient(135deg, #0d9488, #0891b2); border: none; border-radius: 8px; color: white; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 8px rgba(13,148,136,0.3); }
  .ai-send-btn:hover:not(:disabled) { transform: scale(1.05); }
  .ai-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .ai-md-p { margin: 0 0 8px 0; }
  .ai-md-ul, .ai-md-ol { margin: 4px 0 8px 0; padding-left: 18px; }
  .ai-md-li { margin-bottom: 3px; }
  .ai-md-h { color: #e2e8f0; margin: 10px 0 6px; font-weight: 700; }
  .ai-md-h2 { font-size: 13px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 4px; }
  .ai-md-h3 { font-size: 12px; color: #94a3b8; }
  .ai-md-strong { color: #f1f5f9; font-weight: 700; }
  .ai-md-blockquote { border-left: 3px solid rgba(139,92,246,0.5); margin: 6px 0; padding: 6px 10px; background: rgba(139,92,246,0.06); border-radius: 0 6px 6px 0; color: #94a3b8; }
  .ai-code-inline { background: rgba(255,255,255,0.1); border-radius: 4px; padding: 1px 5px; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #fbbf24; }
  .ai-code-block { background: #0d1117; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 10px 12px; overflow-x: auto; margin: 6px 0; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #a5f3fc; line-height: 1.6; }
  @keyframes ai-spin { to { transform: rotate(360deg); } }
  .ai-spinner { animation: ai-spin 0.8s linear infinite; }
`;

