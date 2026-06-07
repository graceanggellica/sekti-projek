"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";

// --- Constants & Configuration ---
const STORAGE_KEY = "lms-performance-balloon-position";
const EDGE_PADDING = 16;

const PERFORMANCE_CONFIG = {
  HIGH: {
    label: "Performa High",
    icon: "🟢",
    color: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  },
  MEDIUM: {
    label: "Performa Medium",
    icon: "🟡",
    color: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  },
  LOW: {
    label: "Performa Low",
    icon: "🔴",
    color: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  },
};

// --- Helper Functions ---
function resolvePerformanceConfig(performance) {
  if (!performance) {
    return PERFORMANCE_CONFIG.MEDIUM;
  }
  return (
    PERFORMANCE_CONFIG[performance] ?? {
      label: `Performa : ${performance}`,
      icon: "⭐",
      color: "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
    }
  );
}

// --- Main Component ---
export default function PerformanceBalloon() {
  // --- State and Refs ---
  const containerRef = useRef(null);
  const dragData = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [hydrated, setHydrated] = useState(false);
  const [payload, setPayload] = useState(null);
  const performanceConfig = useMemo(() => resolvePerformanceConfig(payload?.performance), [payload?.performance]);
  const displayError = useMemo(() => {
    if (!payload?.error) return null;
    const errStr = payload.error.toLowerCase();
    if (errStr.includes("credential") || errStr.includes("authentication") || errStr.includes("postgres") || errStr.includes("prisma")) {
      return "Koneksi database bermasalah (Kredensial tidak valid)";
    }
    if (errStr.includes("unauthorized") || errStr.includes("401")) {
      return "Sesi login berakhir. Harap login kembali.";
    }
    return "Gagal memuat metrik performa.";
  }, [payload?.error]);

  // --- Data Fetching Effect ---
  useEffect(() => {
    let cancelled = false;
    async function loadMetrics() {
      try {
        const response = await fetch("/api/eq-metrics/", { cache: "no-store" });
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          const msg = errData.error ?? `HTTP error! status: ${response.status}`;
          throw new Error(msg);
        }
        const data = await response.json();
        if (!cancelled) setPayload(data);
      } catch (err) {
        console.error("PerformanceBalloon fetch error:", err);
        // Show a fallback UI with error info; using LOW performance as default
        if (!cancelled) setPayload({ performance: "LOW", metrics: null, error: err.message });
      }
    }
    loadMetrics();
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Position Handling ---
  const clampPosition = useCallback((x, y) => {
    if (typeof window === "undefined") return { x, y };
    const el = containerRef.current;
    const width = el?.offsetWidth ?? 260;
    const height = el?.offsetHeight ?? 120;
    const maxX = window.innerWidth - width - EDGE_PADDING;
    const maxY = window.innerHeight - height - EDGE_PADDING;
    return {
      x: Math.max(EDGE_PADDING, Math.min(x, maxX)),
      y: Math.max(EDGE_PADDING, Math.min(y, maxY)),
    };
  }, []);

  const persistPosition = useCallback((pos) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
    } catch (err) {
      console.warn("Failed to persist balloon position", err);
    }
  }, []);

  // --- Initial Position & Hydration ---
  useEffect(() => {
    let initialPos = { x: window.innerWidth - 260 - EDGE_PADDING, y: window.innerHeight - 120 - EDGE_PADDING };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) initialPos = JSON.parse(raw);
    } catch (err) {
      console.warn("Failed to read cached position", err);
    }
    setPosition(clampPosition(initialPos.x, initialPos.y));
    setHydrated(true);
  }, [clampPosition]);

  // --- Dragging Logic ---
  const handlePointerMove = useCallback(
    (event) => {
      if (!dragData.current) return;
      const { startX, startY, initialX, initialY } = dragData.current;
      const isTouch = event.type.startsWith("touch");
      const currentX = isTouch ? event.touches[0].clientX : event.clientX;
      const currentY = isTouch ? event.touches[0].clientY : event.clientY;
      const newPos = clampPosition(initialX + (currentX - startX), initialY + (currentY - startY));
      setPosition(newPos);
    },
    [clampPosition]
  );

  const endDragging = useCallback(() => {
    if (!dragData.current) return;
    persistPosition(position);
    dragData.current = null;
    window.removeEventListener("mousemove", handlePointerMove);
    window.removeEventListener("mouseup", endDragging);
    window.removeEventListener("touchmove", handlePointerMove);
    window.removeEventListener("touchend", endDragging);
  }, [handlePointerMove, persistPosition, position]);

  const startDragging = useCallback(
    (event) => {
      const isTouch = event.type === "touchstart";
      dragData.current = {
        startX: isTouch ? event.touches[0].clientX : event.clientX,
        startY: isTouch ? event.touches[0].clientY : event.clientY,
        initialX: position.x,
        initialY: position.y,
      };
      window.addEventListener("mousemove", handlePointerMove);
      window.addEventListener("mouseup", endDragging);
      window.addEventListener("touchmove", handlePointerMove, { passive: false });
      window.addEventListener("touchend", endDragging);
    },
    [endDragging, handlePointerMove, position]
  );

  // --- Event Listener Effects ---
  useEffect(() => {
    const handleResize = () => setPosition((prev) => clampPosition(prev.x, prev.y));
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [clampPosition]);

  if (!hydrated) return null;

  return (
    <div
      ref={containerRef}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      className="fixed top-0 left-0 z-50 select-none transition-opacity duration-300 font-sans"
      aria-live="polite"
    >
      <div
        onMouseDown={startDragging}
        onTouchStart={startDragging}
        className={clsx(
          "w-64 max-w-[80vw] cursor-move rounded-2xl border",
          "bg-white/80 backdrop-blur-md border-slate-200",
          "dark:bg-slate-800/80 dark:border-slate-700",
          "shadow-xl shadow-black/10",
          "transition-transform duration-200 ease-in-out hover:scale-105"
        )}
      >
        <div className="flex flex-col p-3">
          <div className="flex items-center gap-3">
            <div className={clsx("flex h-10 w-10 items-center justify-center rounded-full text-lg font-semibold transition-colors", performanceConfig.color)} aria-hidden="true">
              {performanceConfig.icon}
            </div>
            <p className="flex-1 text-sm font-semibold text-slate-900 dark:text-slate-100"> {performanceConfig.label}</p>
          </div>
          
          {displayError && (
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/50 flex flex-col gap-2">
              <p className="text-xs text-red-500 dark:text-red-400 font-medium leading-relaxed">
                {displayError}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="w-full py-1.5 text-xs font-semibold bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
