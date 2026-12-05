import React, { useEffect, useRef, useState } from "react";
import "katex/dist/katex.min.css";
import { X } from "lucide-react";
import type { TocHeading } from "../types";
import { renderMarkdownDocument } from "../utils/renderEngine";
import { TocTree } from "./TocTree";

interface MarkdownReaderProps {
  rawMarkdown: string;
  mdUrlPath: string;
  courseImageIndex: Map<string, string>;
  globalImageIndex: Map<string, string>;
  resolveWikilink: (target: string) => string | null;
  onOpenFile: (urlPath: string) => void;
  onImageClick: (src: string, alt: string) => void;
  wide: boolean;
}

const StaticArticle = React.memo(function StaticArticle({
  html,
  onArticleClick,
}: {
  html: string;
  onArticleClick: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      className="markdown-body"
      onClick={onArticleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

const CHECK_ICON = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;

export default function MarkdownReader({
  rawMarkdown,
  mdUrlPath,
  courseImageIndex,
  globalImageIndex,
  resolveWikilink,
  onOpenFile,
  onImageClick,
  wide,
}: MarkdownReaderProps) {
  const [html, setHtml] = useState<string>("");
  const [toc, setToc] = useState<TocHeading[]>([]);
  const [rendering, setRendering] = useState<boolean>(true);
  const [activeId, setActiveId] = useState<string>("");
  const [mermaidZoomSvg, setMermaidZoomSvg] = useState<string | null>(null);

  // Keep latest callbacks in refs so StaticArticle never re-renders on parent updates
  const openFileRef = useRef(onOpenFile);
  openFileRef.current = onOpenFile;
  const imageClickRef = useRef(onImageClick);
  imageClickRef.current = onImageClick;

  useEffect(() => {
    let cancelled = false;
    setRendering(true);

    renderMarkdownDocument(rawMarkdown, {
      mdUrlPath,
      courseImageIndex,
      globalImageIndex,
      resolveWikilink,
    }).then((result) => {
      if (cancelled) return;
      setHtml(result.html);
      setToc(result.toc);
      setActiveId(result.toc[0]?.id ?? "");
      setRendering(false);
    });

    return () => {
      cancelled = true;
    };
  }, [rawMarkdown, mdUrlPath, courseImageIndex, globalImageIndex, resolveWikilink]);

  // Lightweight rAF-throttled scroll spy (only updates tiny TOC sidebar, never touches article DOM)
  useEffect(() => {
    if (toc.length < 2) return;
    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      let current = toc[0].id;
      for (const h of toc) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 120) {
          current = h.id;
        } else if (el && el.getBoundingClientRect().top > 120) {
          break;
        }
      }
      setActiveId((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateActive);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [toc]);

  useEffect(() => {
    if (!mermaidZoomSvg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMermaidZoomSvg(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mermaidZoomSvg]);

  const handleArticleClick = useRef((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // 1. Copy code block
    const copyBtn = target.closest<HTMLButtonElement>('[data-action="copy-code"]');
    if (copyBtn) {
      const codeEl = copyBtn.closest(".code-block")?.querySelector(".code-block-body code");
      if (codeEl) {
        const originalHtml = copyBtn.innerHTML;
        navigator.clipboard?.writeText(codeEl.textContent ?? "").then(() => {
          copyBtn.classList.add("is-copied");
          copyBtn.innerHTML = `${CHECK_ICON}<span>已复制</span>`;
          setTimeout(() => {
            copyBtn.classList.remove("is-copied");
            copyBtn.innerHTML = originalHtml;
          }, 1800);
        });
      }
      return;
    }

    // 2. Mermaid zoom
    const zoomTrigger = target.closest<HTMLElement>('[data-action="mermaid-zoom"]');
    if (zoomTrigger) {
      const stage = zoomTrigger.closest(".mermaid-card")?.querySelector(".mermaid-stage");
      if (stage) setMermaidZoomSvg(stage.innerHTML);
      return;
    }

    // 3. Mermaid source/diagram toggle
    const toggleBtn = target.closest<HTMLButtonElement>('[data-action="mermaid-toggle"]');
    if (toggleBtn) {
      const card = toggleBtn.closest(".mermaid-card");
      if (card) {
        const isSource = card.classList.toggle("is-source");
        const span = toggleBtn.querySelector("span");
        if (span) span.textContent = isSource ? "图表" : "源码";
      }
      return;
    }

    // 4. Mermaid copy source
    const mmdCopyBtn = target.closest<HTMLButtonElement>('[data-action="mermaid-copy"]');
    if (mmdCopyBtn) {
      const srcEl = mmdCopyBtn.closest(".mermaid-card")?.querySelector(".mermaid-source code");
      if (srcEl) {
        const originalHtml = mmdCopyBtn.innerHTML;
        navigator.clipboard?.writeText(srcEl.textContent ?? "").then(() => {
          mmdCopyBtn.classList.add("is-copied");
          mmdCopyBtn.innerHTML = `${CHECK_ICON}<span>已复制</span>`;
          setTimeout(() => {
            mmdCopyBtn.classList.remove("is-copied");
            mmdCopyBtn.innerHTML = originalHtml;
          }, 1800);
        });
      }
      return;
    }

    // 5. Obsidian internal wikilink
    const wikilink = target.closest<HTMLAnchorElement>("a[data-wikilink-url]");
    if (wikilink) {
      e.preventDefault();
      const url = wikilink.getAttribute("data-wikilink-url");
      if (url) openFileRef.current(url);
      return;
    }

    // 6. Image lightbox (supports both markdown images and inline HTML <img>)
    const img = target.closest<HTMLImageElement>("img");
    if (img && img.src) {
      const src = img.getAttribute("data-lightbox-src") || img.src;
      const alt = img.getAttribute("data-lightbox-alt") || img.alt || "";
      imageClickRef.current(src, alt);
    }
  }).current;

  function jumpToHeading(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
  }

  const showToc = toc.length >= 2;

  return (
    <>
      <div className={`reader-layout ${showToc ? "has-toc" : ""} ${wide ? "is-wide" : ""}`}>
        <article className="reader-article">
          {rendering ? (
            <div className="empty-state">正在渲染文档与语法高亮…</div>
          ) : (
            <StaticArticle html={html} onArticleClick={handleArticleClick} />
          )}
        </article>

        {showToc && (
          <TocTree headings={toc} activeId={activeId} onJump={jumpToHeading} />
        )}
      </div>

      {mermaidZoomSvg && (
        <div
          className="lightbox-backdrop"
          onClick={() => setMermaidZoomSvg(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Mermaid 图表放大预览"
        >
          <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-caption">Mermaid 图表预览 (Pele)</span>
            <button
              type="button"
              className="icon-btn-dark"
              onClick={() => setMermaidZoomSvg(null)}
              aria-label="关闭预览"
            >
              <X size={18} />
            </button>
          </div>
          <div className="lightbox-stage" onClick={() => setMermaidZoomSvg(null)}>
            <div
              className="mermaid-zoom-canvas pele"
              onClick={(e) => e.stopPropagation()}
              dangerouslySetInnerHTML={{ __html: mermaidZoomSvg }}
            />
          </div>
        </div>
      )}
    </>
  );
}
