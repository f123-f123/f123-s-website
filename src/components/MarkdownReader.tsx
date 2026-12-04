import React, { Suspense, useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import "katex/dist/katex.min.css";
import { Check, Copy, Link2, ListTree } from "lucide-react";
import type { TocHeading } from "../types";
import { encodeUrlPath } from "../utils/format";
import { extractToc, makeSlugger, parseObsidianAlt, preprocessMarkdown } from "../utils/markdown";

const MermaidDiagram = React.lazy(() => import("./MermaidDiagram"));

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

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return "";
}

function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const langMatch = /language-([^\s]+)/.exec(className || "");
  const lang = langMatch ? langMatch[1] : "";
  const rawCode = getNodeText(children).replace(/\n$/, "");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <div className="code-block">
      <div className="code-block-bar">
        <span className="code-block-lang">{lang || "code"}</span>
        <button type="button" className="code-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? "已复制" : "复制"}</span>
        </button>
      </div>
      <pre>
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

interface MarkdownArticleProps {
  processed: string;
  mdUrlPath: string;
  courseImageIndex: Map<string, string>;
  globalImageIndex: Map<string, string>;
  resolveWikilink: (target: string) => string | null;
  onOpenFile: (urlPath: string) => void;
  onImageClick: (src: string, alt: string) => void;
}

const MarkdownArticle = React.memo(function MarkdownArticle({
  processed,
  mdUrlPath,
  courseImageIndex,
  globalImageIndex,
  resolveWikilink,
  onOpenFile,
  onImageClick,
}: MarkdownArticleProps) {
  const baseDir = mdUrlPath.split("/").slice(0, -1).join("/");
  const slug = makeSlugger();

  function resolveImgSrc(src: string): string {
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:") || src.startsWith("/")) {
      return src;
    }
    let rawName = src;
    try {
      rawName = decodeURIComponent(src);
    } catch {
      // keep raw
    }
    const lower = rawName.toLowerCase();
    const baseName = lower.split("/").pop() ?? lower;

    // 1. Prefer image inside the same course (avoids cross-course filename collisions)
    const courseHit = courseImageIndex.get(lower) ?? courseImageIndex.get(baseName);
    if (courseHit) return encodeUrlPath(courseHit);

    // 2. Fallback to global image index
    const globalHit = globalImageIndex.get(lower) ?? globalImageIndex.get(baseName);
    if (globalHit) return encodeUrlPath(globalHit);

    // 3. Relative to markdown file's own directory
    return encodeUrlPath(`${baseDir}/${rawName}`);
  }

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeRaw, rehypeKatex]}
        components={{
          h1({ children }) {
            const id = slug(getNodeText(children));
            return <h1 id={id}>{children}</h1>;
          },
          h2({ children }) {
            const id = slug(getNodeText(children));
            return <h2 id={id}>{children}</h2>;
          },
          h3({ children }) {
            const id = slug(getNodeText(children));
            return <h3 id={id}>{children}</h3>;
          },
          img({ src, alt }) {
            if (!src) return null;
            const resolved = resolveImgSrc(src);
            const { label, width } = parseObsidianAlt(alt);
            return (
              <figure className="md-figure">
                <img
                  src={resolved}
                  alt={label}
                  loading="lazy"
                  style={width ? { width: `${width}px`, maxWidth: "100%" } : undefined}
                  onClick={() => onImageClick(resolved, label)}
                  title="点击放大查看"
                />
              </figure>
            );
          },
          a({ href, children, node: _node, ...rest }) {
            const WIKILINK_PREFIX = "#__wikilink__/";
            if (href && href.startsWith(WIKILINK_PREFIX)) {
              const target = decodeURIComponent(href.slice(WIKILINK_PREFIX.length));
              const resolvedUrl = resolveWikilink(target);
              if (resolvedUrl) {
                return (
                  <a
                    href={`#/file?path=${encodeURIComponent(resolvedUrl)}`}
                    className="wikilink"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenFile(resolvedUrl);
                    }}
                  >
                    <Link2 size={13} />
                    <span>{children}</span>
                  </a>
                );
              }
              return (
                <span className="wikilink is-missing" title={`未找到笔记：${target}`}>
                  {children}
                </span>
              );
            }
            const isExternal = href && /^https?:\/\//i.test(href);
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noreferrer" : undefined}
                {...rest}
              >
                {children}
              </a>
            );
          },
          pre({ children }) {
            const child = React.Children.only(children);
            if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(child)) {
              const cls = child.props.className || "";
              if (/\blanguage-mermaid\b/i.test(cls)) {
                const rawCode = getNodeText(child.props.children).replace(/\n$/, "");
                return (
                  <Suspense fallback={<div className="mermaid-loading">正在加载 Mermaid 引擎…</div>}>
                    <MermaidDiagram code={rawCode} />
                  </Suspense>
                );
              }
              return <CodeBlock className={cls}>{child.props.children}</CodeBlock>;
            }
            return <pre>{children}</pre>;
          },
          table({ children }) {
            return (
              <div className="table-wrap">
                <table>{children}</table>
              </div>
            );
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
});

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
  const processed = useMemo(() => preprocessMarkdown(rawMarkdown), [rawMarkdown]);
  const toc = useMemo<TocHeading[]>(() => extractToc(rawMarkdown), [rawMarkdown]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (toc.length === 0) return;
    setActiveId(toc[0].id);

    const onScroll = () => {
      let current = toc[0].id;
      for (const h of toc) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 120) {
          current = h.id;
        }
      }
      setActiveId(current);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);

  function jumpToHeading(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
  }

  const showToc = toc.length >= 2;

  return (
    <div className={`reader-layout ${showToc ? "has-toc" : ""} ${wide ? "is-wide" : ""}`}>
      <article className="reader-article">
        <MarkdownArticle
          processed={processed}
          mdUrlPath={mdUrlPath}
          courseImageIndex={courseImageIndex}
          globalImageIndex={globalImageIndex}
          resolveWikilink={resolveWikilink}
          onOpenFile={onOpenFile}
          onImageClick={onImageClick}
        />
      </article>

      {showToc && (
        <aside className="reader-toc" aria-label="目录大纲">
          <div className="toc-header">
            <ListTree size={14} />
            <span>目录大纲</span>
            <small>{toc.length}</small>
          </div>
          <nav className="toc-list">
            {toc.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`toc-item level-${h.level} ${activeId === h.id ? "active" : ""}`}
                onClick={() => jumpToHeading(h.id)}
                title={h.text}
              >
                {h.text}
              </button>
            ))}
          </nav>
        </aside>
      )}
    </div>
  );
}
