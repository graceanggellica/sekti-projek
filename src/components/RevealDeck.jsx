"use client";
import { useEffect, useRef } from "react";

export default function RevealDeck({ children, options, style, onReady, onSlideChanged, onSynced }) {
  const deckRef = useRef(null);
  const instanceRef = useRef(null);
  const observerRef = useRef(null);

  // Initialize once on mount (React StrictMode will also unmount/mount; we clean up properly)
  useEffect(() => {
    let cancelled = false;

    async function setup() {
      try {
        if (!deckRef.current || instanceRef.current) return;
        // Load Reveal.js CSS secara lazy hanya saat komponen ini dipakai
        await import("reveal.js/dist/reset.css");
        await import("reveal.js/dist/reveal.css");
        await import("reveal.js/dist/theme/white.css");
        await import("reveal.js/plugin/highlight/monokai.css");
        const Reveal = (await import("reveal.js/dist/reveal.esm.js")).default;
        const plugins = [];
        try {
          const Markdown = (await import("reveal.js/plugin/markdown/markdown.esm.js")).default;
          plugins.push(Markdown);
        } catch {}
        try {
          const Highlight = (await import("reveal.js/plugin/highlight/highlight.esm.js")).default;
          plugins.push(Highlight);
        } catch {}
        try {
          const Notes = (await import("reveal.js/plugin/notes/notes.esm.js")).default;
          plugins.push(Notes);
        } catch {}

        const deck = new Reveal(deckRef.current, {
          // Do not force hash navigation by default; allow override via options
          hash: options?.hash ?? false,
          slideNumber: options?.slideNumber ?? true,
          embedded: options?.embedded ?? true,
          plugins,
          ...(options || {}),
        });

        await deck.initialize();
        try {
          onReady && onReady(deck);
        } catch {}

        if (onSlideChanged) {
          const handler = (event) => {
            try {
              onSlideChanged(event, deck);
            } catch {}
          };
          deck.on("slidechanged", handler);
          // save ref to remove later
          instanceRef.current = deck;
          instanceRef.current.__slideHandler = handler;
        }
        if (!cancelled) instanceRef.current = deck;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error("Reveal initialization failed:", err);
        if (deckRef.current) deckRef.current.classList.add("ready");
      }
    }

    setup();

    return () => {
      cancelled = true;
      try {
        if (instanceRef.current?.__slideHandler && instanceRef.current?.off) {
          instanceRef.current.off("slidechanged", instanceRef.current.__slideHandler);
        }
        instanceRef.current?.destroy?.();
      } catch {}
      instanceRef.current = null;
    };
  }, []);

  // When slide content changes (e.g., after PDF pages load), ask Reveal to rescan and layout
  useEffect(() => {
    try {
      if (instanceRef.current) {
        instanceRef.current.sync();
        instanceRef.current.layout();
        if (onSynced) onSynced(instanceRef.current);
      }
    } catch {}
  }, [children, onSynced]);

  // Watch for DOM mutations under .slides (e.g., when raw <section> nodes are injected)
  useEffect(() => {
    const container = deckRef.current;
    if (!container) return;
    const slidesEl = container.querySelector(".slides");
    if (!slidesEl) return;

    const cb = () => {
      try {
        if (instanceRef.current) {
          instanceRef.current.sync();
          instanceRef.current.layout();
          if (onSynced) onSynced(instanceRef.current);
        }
      } catch {}
    };
    const mo = new MutationObserver(() => {
      // throttle via rAF
      if (observerRef.current && observerRef.current.__scheduled) return;
      observerRef.current = mo;
      observerRef.current.__scheduled = true;
      requestAnimationFrame(() => {
        observerRef.current.__scheduled = false;
        cb();
      });
    });
    mo.observe(slidesEl, { childList: true, subtree: true });
    observerRef.current = mo;
    return () => {
      try {
        mo.disconnect();
      } catch {}
      if (observerRef.current === mo) observerRef.current = null;
    };
  }, [onSynced]);

  // Apply option changes without re-initializing
  useEffect(() => {
    if (instanceRef.current && options) {
      try {
        instanceRef.current.configure(options);
      } catch {}
    }
  }, [options]);

  return (
    <div className="reveal" ref={deckRef} style={style}>
      <div className="slides" suppressHydrationWarning>
        {children}
      </div>
    </div>
  );
}
