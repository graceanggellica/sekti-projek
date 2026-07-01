// src/hooks/useAiFeedback.js
"use client";

import { useState, useCallback, useRef } from "react";

/**
 * Hook untuk mengelola state AI Feedback Panel.
 * 
 * @param {object} options
 * @param {string} options.language - Bahasa pemrograman (default: "java")
 * @param {number} options.inlineDebounceMs - Delay debounce untuk inline (ms, default: 2000)
 * 
 * @returns {object} - state dan handler untuk panel
 */
export function useAiFeedback({ language = "java", inlineDebounceMs = 2000 } = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [code, setCode] = useState("");
  const [cursorLine, setCursorLine] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  // Ref for debounce timer
  const inlineTimer = useRef(null);
  const lastInlineLine = useRef(null);

  /** Buka panel pada tab tertentu */
  const openPanel = useCallback((tab = "chat") => {
    setActiveTab(tab);
    setIsOpen(true);
  }, []);

  /** Tutup panel */
  const closePanel = useCallback(() => setIsOpen(false), []);

  /** Toggle panel */
  const togglePanel = useCallback(() => setIsOpen((v) => !v), []);

  /**
   * Panggil ini ketika muncul compile/runtime error.
   * Akan otomatis membuka panel di tab "error".
   */
  const triggerErrorFeedback = useCallback((msg, currentCode = "") => {
    setErrorMessage(msg);
    setCode(currentCode);
    openPanel("error");
  }, [openPanel]);

  /**
   * Panggil ini saat kode di editor berubah (debounced).
   * Akan meng-update code dan cursor position.
   * Jika panel sudah buka di tab inline, akan auto-refresh.
   */
  const onCodeChange = useCallback((newCode, line = 0) => {
    setCode(newCode);
    setCursorLine(line);

    if (inlineTimer.current) clearTimeout(inlineTimer.current);

    // Only debounce if panel is open on inline tab
    // (actual inline fetch is triggered by user clicking the button in the panel)
    inlineTimer.current = setTimeout(() => {
      lastInlineLine.current = line;
    }, inlineDebounceMs);
  }, [inlineDebounceMs]);

  /**
   * Panggil ketika cursor berpindah posisi.
   */
  const onCursorChange = useCallback((line) => {
    setCursorLine(line);
  }, []);

  return {
    // State
    isOpen,
    activeTab,
    code,
    cursorLine,
    errorMessage,
    language,

    // Actions
    openPanel,
    closePanel,
    togglePanel,
    triggerErrorFeedback,
    onCodeChange,
    onCursorChange,
    setActiveTab,
  };
}

