"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useDisclosure, useMediaQuery } from "@mantine/hooks";

import { XAPI_VERBS } from "@/lib/xapi-helpers";

export function useWorkspaceLayout({ sendEvent, allowCopyPaste = false }) {
  const [toast, setToast] = useState({ open: false, kind: "success", message: "" });
  const fireToast = useCallback((message, kind = "success") => {
    setToast({ open: true, kind, message });
    setTimeout(() => setToast((t) => ({ ...t, open: false })), 2200);
  }, []);

  const blockAiTextareaCopyPaste = useCallback(
    (e, type) => {
      if (allowCopyPaste) return;
      e.preventDefault();
      e.stopPropagation();
      fireToast(
        type === "paste"
          ? "?? Paste dinonaktifkan pada kotak pertanyaan AI"
          : "?? Copy dinonaktifkan pada kotak pertanyaan AI",
        "error"
      );
    },
    [allowCopyPaste, fireToast]
  );

  const containerRef = useRef(null);
  const editorHeightResizeRef = useRef(null);
  const [isResizing, setIsResizing] = useState(false);
  const [editorWidthPct, setEditorWidthPct] = useState(66.6667);
  const [editorHeight, setEditorHeight] = useState(480);
  const [isResizingEditorHeight, setIsResizingEditorHeight] = useState(false);

  const [opened, { open, close }] = useDisclosure(false);
  const isSmall = useMediaQuery("(max-width: 992px)");
  const [aiPanelOpen, setAiPanelOpen] = useState(true);

  useEffect(() => setAiPanelOpen(!isSmall), [isSmall]);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback(
    (e) => {
      if (!isResizing || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      if (pct < 25) pct = 25;
      if (pct > 75) pct = 75;
      setEditorWidthPct(pct);
    },
    [isResizing]
  );

  const handleMouseUp = useCallback(() => {
    if (!isResizing) return;
    setIsResizing(false);
    const span = Math.round((editorWidthPct / 100) * 12);
    sendEvent(
      XAPI_VERBS.interacted,
      "/auth/dashboard/workspace/editor/ui/resize-columns",
      "Resize Editor/AI Columns",
      "http://adlnet.gov/expapi/activities/interaction",
      {
        "https://app.example.com/xapi/ext/editorSpan": span,
        "https://app.example.com/xapi/ext/editorPct": editorWidthPct,
      }
    );
  }, [editorWidthPct, isResizing, sendEvent]);

  useEffect(() => {
    if (!isResizing) return undefined;
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp, isResizing]);

  useEffect(() => {
    const onMove = (e) => {
      if (!isResizingEditorHeight) return;
      const editorContainer = document.querySelector(".editor-container");
      if (!editorContainer) return;
      const rect = editorContainer.getBoundingClientRect();
      const newH = e.clientY - rect.top;
      if (newH > 200 && newH < 1000) setEditorHeight(newH);
    };
    const onUp = () => {
      if (!isResizingEditorHeight) return;
      sendEvent(
        XAPI_VERBS.interacted,
        "/auth/dashboard/workspace/editor/ui/editor",
        "Resize editor height",
        "http://adlnet.gov/expapi/activities/interaction",
        { "https://app.example.com/xapi/ext/height": editorHeight }
      );
      setIsResizingEditorHeight(false);
    };
    if (isResizingEditorHeight) {
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    }
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [editorHeight, isResizingEditorHeight, sendEvent]);

  return {
    toast,
    fireToast,
    containerRef,
    isSmall,
    aiPanelOpen,
    setAiPanelOpen,
    editorWidthPct,
    handleMouseDown,
    isResizing,
    editorHeight,
    setEditorHeight,
    editorHeightResizeRef,
    setIsResizingEditorHeight,
    isResizingEditorHeight,
    open,
    close,
    opened,
    blockAiTextareaCopyPaste,
  };
}

