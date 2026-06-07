"use client";
import { useEffect, useState } from "react";

/* Helpers */
function joinURL(baseAbs, rel) {
  try {
    return new URL(rel, baseAbs).toString();
  } catch {
    return rel;
  }
}
function makeBaseAbs(basePath, subdir = "") {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const b = `${basePath || ""}`.replace(/\/$/, "");
  const s = subdir ? `/${subdir.replace(/^\//, "").replace(/\/$/, "")}` : "";
  return `${origin}${b}${s}/`;
}
function dirname(p = "") {
  const i = p.lastIndexOf("/");
  return i === -1 ? "" : p.slice(0, i);
}
function parseStyle(txt) {
  const out = {};
  if (!txt) return out;
  txt.split(";").forEach((p) => {
    const [k, ...r] = p.split(":");
    if (!k || !r.length) return;
    out[k.trim().replace(/-([a-z])/g, (_, g) => g.toUpperCase())] = r.join(":").trim();
  });
  return out;
}
function absolutize(root, baseAbs) {
  const fix = (sel, attr) =>
    root.querySelectorAll(sel).forEach((el) => {
      const v = el.getAttribute(attr);
      if (!v) return;
      if (/^(?:https?:)?\/\//.test(v) || v.startsWith("/") || v.startsWith("data:")) return;
      el.setAttribute(attr, joinURL(baseAbs, v));
    });
  fix("img[src]", "src");
  fix("source[src]", "src");
  fix("video[src]", "src");
  fix("a[href]", "href");
  fix("link[href]", "href");
  // reveal background attributes
  root.querySelectorAll("section[data-background-image]").forEach((sec) => {
    const v = sec.getAttribute("data-background-image");
    if (v && !/^(?:https?:)?\/\//.test(v) && !v.startsWith("/") && !v.startsWith("data:")) sec.setAttribute("data-background-image", joinURL(baseAbs, v));
  });
}
function extractSections(html, baseAbs) {
  const dom = new DOMParser().parseFromString(html, "text/html");
  const scope = dom.body || dom;
  absolutize(scope, baseAbs);
  const nodes = [...scope.querySelectorAll("section")];
  if (nodes.length) {
    return nodes.map((sec) => {
      const props = {};
      [...(sec.attributes || [])].forEach((a) => {
        if (a.name === "class") props.className = a.value;
        else if (a.name === "style") props.style = parseStyle(a.value);
        else props[a.name] = a.value;
      });
      return { props, html: sec.innerHTML };
    });
  }
  return [{ props: { "data-background-color": "#ffffff" }, html: scope.innerHTML }];
}

/* Component */
export default function ManualSlides({ basePath, deckFile = null, slides = [] }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const out = [];
        if (deckFile) {
          const url = deckFile.startsWith("/") ? deckFile : `${basePath.replace(/\/$/, "")}/${deckFile}`;
          const text = await (await fetch(url, { cache: "no-store" })).text();
          const baseAbs = makeBaseAbs(basePath, dirname(deckFile));
          if (!cancelled) out.push(...extractSections(text, baseAbs));
        } else if (Array.isArray(slides) && slides.length) {
          for (const name of slides) {
            const url = `${basePath.replace(/\/$/, "")}/slides/${name}`;
            const text = await (await fetch(url, { cache: "no-store" })).text();
            const baseAbs = makeBaseAbs(basePath, `slides/${dirname(name)}`);
            if (cancelled) return;
            out.push(...extractSections(text, baseAbs));
          }
        }
        if (!cancelled) setSections(out);
      } catch (e) {
        if (!cancelled) setError(e?.message || "Gagal memuat slide");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [basePath, deckFile, JSON.stringify(slides)]);

  if (error)
    return (
      <section>
        <p style={{ color: "red" }}>Gagal memuat slide: {error}</p>
      </section>
    );
  if (loading && sections.length === 0)
    return (
      <section>
        <p>Memuat slide...</p>
      </section>
    );

  return (
    <>
      {sections.map((s, i) => (
        <section key={i} {...s.props} dangerouslySetInnerHTML={{ __html: s.html }} />
      ))}
    </>
  );
}
