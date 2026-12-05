import MarkdownIt from "markdown-it";
import katex from "katex";
import type { HighlighterCore } from "shiki/core";
import type { TocHeading } from "../types";
import { encodeUrlPath } from "./format";
import { makeSlugger, parseObsidianAlt, preprocessMarkdown } from "./markdown";
import { ensureShikiLanguages, highlightWithShiki } from "./shikiHighlighter";

export interface RenderContext {
  mdUrlPath: string;
  courseImageIndex: Map<string, string>;
  globalImageIndex: Map<string, string>;
  resolveWikilink: (target: string) => string | null;
}

export interface RenderedMarkdown {
  html: string;
  toc: TocHeading[];
}

type PeleRenderFn = (source: string) => { svg: string };
let pelePromise: Promise<PeleRenderFn> | null = null;

function getPeleRender(): Promise<PeleRenderFn> {
  if (!pelePromise) {
    pelePromise = import("pele").then((m) => m.render);
  }
  return pelePromise;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderKatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: true,
    });
  } catch {
    return `<code>${escapeHtml(expr)}</code>`;
  }
}

type MarkdownItInstance = InstanceType<typeof MarkdownIt>;

/**
 * Fast, Pandoc/KaTeX-compatible inline ($...$) and block ($$...$$) math plugin for markdown-it.
 */
function mathPlugin(md: MarkdownItInstance) {
  // Inline math: $...$ and inline $$...$$
  md.inline.ruler.after("escape", "math_inline", (state, silent) => {
    const start = state.pos;
    if (state.src.charCodeAt(start) !== 0x24 /* $ */) return false;

    const max = state.posMax;
    const isDouble = start + 1 < max && state.src.charCodeAt(start + 1) === 0x24;
    const delimLen = isDouble ? 2 : 1;
    const contentStart = start + delimLen;

    if (contentStart >= max) return false;

    // For single $, opening $ cannot be followed by whitespace
    if (!isDouble) {
      const nextChar = state.src.charCodeAt(contentStart);
      if (nextChar === 0x20 || nextChar === 0x09 || nextChar === 0x0a) return false;
    }

    let pos = contentStart;
    let found = false;
    while (pos < max) {
      const ch = state.src.charCodeAt(pos);
      if (ch === 0x5c /* \ */) {
        pos += 2;
        continue;
      }
      if (ch === 0x24 /* $ */) {
        if (isDouble) {
          if (pos + 1 < max && state.src.charCodeAt(pos + 1) === 0x24) {
            found = true;
            break;
          }
        } else {
          // Closing single $ cannot be preceded by whitespace, and cannot be followed by a digit
          const prevChar = state.src.charCodeAt(pos - 1);
          const afterChar = pos + 1 < max ? state.src.charCodeAt(pos + 1) : 0;
          const prevSpace = prevChar === 0x20 || prevChar === 0x09 || prevChar === 0x0a;
          const afterDigit = afterChar >= 0x30 && afterChar <= 0x39;
          if (!prevSpace && !afterDigit) {
            found = true;
            break;
          }
        }
      }
      pos += 1;
    }

    if (!found || pos === contentStart) return false;

    if (!silent) {
      const token = state.push(isDouble ? "math_inline_display" : "math_inline", "math", 0);
      token.markup = isDouble ? "$$" : "$";
      token.content = state.src.slice(contentStart, pos);
    }

    state.pos = pos + delimLen;
    return true;
  });

  // Block math: $$ ... $$
  md.block.ruler.after("blockquote", "math_block", (state, startLine, endLine, silent) => {
    let pos = state.bMarks[startLine] + state.tShift[startLine];
    let max = state.eMarks[startLine];

    if (pos + 2 > max) return false;
    if (state.src.slice(pos, pos + 2) !== "$$") return false;

    pos += 2;
    let firstLine = state.src.slice(pos, max);

    if (silent) return true;

    // Single-line block math: $$ ... $$
    if (firstLine.trim().endsWith("$$") && firstLine.trim().length >= 2) {
      const trimmed = firstLine.trim();
      const content = trimmed.slice(0, -2);
      const token = state.push("math_block", "math", 0);
      token.block = true;
      token.content = content;
      token.map = [startLine, startLine + 1];
      token.markup = "$$";
      state.line = startLine + 1;
      return true;
    }

    let nextLine = startLine;
    let found = false;
    let lastLine = "";

    while (++nextLine < endLine) {
      pos = state.bMarks[nextLine] + state.tShift[nextLine];
      max = state.eMarks[nextLine];
      if (pos < max && state.tShift[nextLine] < state.blkIndent) break;

      const lineText = state.src.slice(pos, max);
      if (lineText.trim().endsWith("$$")) {
        const idx = lineText.lastIndexOf("$$");
        lastLine = lineText.slice(0, idx);
        found = true;
        break;
      }
    }

    if (!found) return false;

    const middle = state.getLines(startLine + 1, nextLine, state.tShift[startLine], true);
    const content = [firstLine, middle, lastLine].filter((s) => s.length > 0).join("\n");

    const token = state.push("math_block", "math", 0);
    token.block = true;
    token.content = content;
    token.map = [startLine, nextLine + 1];
    token.markup = "$$";
    state.line = nextLine + 1;
    return true;
  });

  md.renderer.rules.math_inline = (tokens, idx) => renderKatex(tokens[idx].content, false);
  md.renderer.rules.math_inline_display = (tokens, idx) =>
    `<div class="math-block">${renderKatex(tokens[idx].content, true)}</div>`;
  md.renderer.rules.math_block = (tokens, idx) =>
    `<div class="math-block">${renderKatex(tokens[idx].content, true)}</div>\n`;
}

function scanFenceLanguages(processedMd: string): { langs: Set<string>; hasMermaid: boolean } {
  const langs = new Set<string>();
  let hasMermaid = false;
  for (const m of processedMd.matchAll(/^[ \t]*(?:`{3,}|~{3,})[ \t]*([^\s`~]*)/gm)) {
    const lang = (m[1] || "").trim().toLowerCase();
    if (!lang) continue;
    if (lang === "mermaid") hasMermaid = true;
    else langs.add(lang);
  }
  return { langs, hasMermaid };
}

function resolveImageUrl(rawSrc: string, ctx: RenderContext): string {
  if (
    rawSrc.startsWith("http://") ||
    rawSrc.startsWith("https://") ||
    rawSrc.startsWith("data:") ||
    rawSrc.startsWith("/")
  ) {
    return rawSrc;
  }
  let decoded = rawSrc;
  try {
    decoded = decodeURIComponent(rawSrc);
  } catch {
    // keep raw
  }
  const lower = decoded.toLowerCase();
  const baseName = lower.split("/").pop() ?? lower;

  const courseHit = ctx.courseImageIndex.get(lower) ?? ctx.courseImageIndex.get(baseName);
  if (courseHit) return encodeUrlPath(courseHit);

  const globalHit = ctx.globalImageIndex.get(lower) ?? ctx.globalImageIndex.get(baseName);
  if (globalHit) return encodeUrlPath(globalHit);

  const baseDir = ctx.mdUrlPath.split("/").slice(0, -1).join("/");
  return encodeUrlPath(`${baseDir}/${decoded}`);
}

const COPY_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const ZOOM_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>`;
const CODE_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`;
const LINK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/></svg>`;

function renderCodeBlockHtml(highlighter: HighlighterCore | null, rawCode: string, info: string): string {
  const code = rawCode.replace(/\n$/, "");
  const rawLang = info.trim().split(/\s+/)[0] || "";
  const displayLang = rawLang || "text";
  const lineCount = code ? code.split("\n").length : 0;

  const shikiHtml = highlightWithShiki(highlighter, code, rawLang);
  const bodyHtml = shikiHtml ?? `<pre class="shiki plain-code"><code>${escapeHtml(code)}</code></pre>`;

  return (
    `<div class="code-block">` +
    `<div class="code-block-bar">` +
    `<div class="code-block-meta">` +
    `<span class="code-block-lang">${escapeHtml(displayLang)}</span>` +
    `<span class="code-block-lines">${lineCount} 行</span>` +
    `</div>` +
    `<button type="button" class="code-copy-btn" data-action="copy-code">${COPY_SVG}<span>复制</span></button>` +
    `</div>` +
    `<div class="code-block-body">${bodyHtml}</div>` +
    `</div>\n`
  );
}

function renderMermaidHtml(peleRender: PeleRenderFn | null, rawCode: string): string {
  const cleanCode = rawCode.replace(/\u00A0/g, " ").trim();
  let svg = "";
  let error = "";
  if (peleRender) {
    try {
      svg = peleRender(cleanCode).svg;
    } catch (err) {
      error = err instanceof Error ? err.message : "Mermaid 图表渲染失败";
    }
  } else {
    error = "Pele 渲染器加载失败";
  }

  const startInSource = !svg || Boolean(error);
  const errorBanner = error ? `<div class="mermaid-error">渲染异常：${escapeHtml(error)}</div>` : "";

  return (
    `<div class="mermaid-card${startInSource ? " is-source" : ""}">` +
    `<div class="mermaid-bar">` +
    `<span class="mermaid-label">Mermaid · Pele</span>` +
    `<div class="mermaid-actions">` +
    (svg
      ? `<button type="button" class="mermaid-btn" data-action="mermaid-zoom" title="全屏放大查看">${ZOOM_SVG}<span>放大</span></button>`
      : "") +
    `<button type="button" class="mermaid-btn" data-action="mermaid-toggle">${CODE_SVG}<span>${startInSource ? "图表" : "源码"}</span></button>` +
    `<button type="button" class="mermaid-btn" data-action="mermaid-copy">${COPY_SVG}<span>复制</span></button>` +
    `</div>` +
    `</div>` +
    (svg
      ? `<div class="mermaid-stage pele" data-action="mermaid-zoom" title="点击放大查看图表">${svg}</div>`
      : "") +
    `<div class="mermaid-source-wrap">${errorBanner}<pre class="mermaid-source"><code>${escapeHtml(cleanCode)}</code></pre></div>` +
    `</div>\n`
  );
}

/**
 * Compile Markdown to high-quality HTML + synchronized TOC using:
 * markdown-it + Shiki (dual light/dark themes, zero-WASM JS engine) + KaTeX + Pele.
 */
export async function renderMarkdownDocument(
  rawMarkdown: string,
  ctx: RenderContext
): Promise<RenderedMarkdown> {
  const processed = preprocessMarkdown(rawMarkdown);
  const { langs, hasMermaid } = scanFenceLanguages(processed);

  const [highlighter, peleRender] = await Promise.all([
    ensureShikiLanguages(langs),
    hasMermaid ? getPeleRender() : Promise.resolve(null),
  ]);

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
  });

  md.use(mathPlugin);

  const toc: TocHeading[] = [];
  const slug = makeSlugger();

  // Headings: assign deterministic IDs and extract h1-h3 TOC in one single pass
  md.renderer.rules.heading_open = (tokens, idx, options, _env, self) => {
    const token = tokens[idx];
    const level = Number(token.tag.slice(1));
    const inline = tokens[idx + 1];
    const text = inline?.children
      ? inline.children
          .map((c) => (c.type === "text" || c.type === "code_inline" || c.type === "math_inline" ? c.content : ""))
          .join("")
          .trim()
      : "";
    if (level >= 1 && level <= 3 && text) {
      const id = slug(text);
      token.attrSet("id", id);
      toc.push({ id, text, level });
    }
    return self.renderToken(tokens, idx, options);
  };

  // Fenced code blocks: Pele for Mermaid, Shiki dual-theme for code
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info.trim();
    const lang = info.split(/\s+/)[0]?.toLowerCase() || "";
    if (lang === "mermaid") {
      return renderMermaidHtml(peleRender, token.content);
    }
    return renderCodeBlockHtml(highlighter, token.content, info);
  };

  // Indented code blocks
  md.renderer.rules.code_block = (tokens, idx) => {
    return renderCodeBlockHtml(highlighter, tokens[idx].content, "");
  };

  // Tables wrapped for horizontal scroll
  md.renderer.rules.table_open = () => `<div class="table-wrap"><table>\n`;
  md.renderer.rules.table_close = () => `</table></div>\n`;

  // Images: Obsidian width support + course-scoped URL resolution + lightbox attributes
  md.renderer.rules.image = (tokens, idx) => {
    const token = tokens[idx];
    const rawSrc = String(token.attrGet("src") ?? "");
    if (!rawSrc) return "";
    const altRaw = token.content || "";
    const { label, width } = parseObsidianAlt(altRaw);
    const resolved = resolveImageUrl(rawSrc, ctx);
    const styleAttr = width ? ` style="width:${width}px;max-width:100%"` : "";
    return (
      `<figure class="md-figure">` +
      `<img src="${escapeHtml(resolved)}" alt="${escapeHtml(label)}" loading="lazy" decoding="async"${styleAttr} ` +
      `data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-alt="${escapeHtml(label)}" title="点击放大查看" />` +
      `</figure>`
    );
  };

  // Links: Obsidian wikilink resolution + safe external links
  const WIKILINK_PREFIX = "#__wikilink__/";
  const defaultLinkOpen =
    md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));
  const defaultLinkClose =
    md.renderer.rules.link_close ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  const missingWikilinkStack: boolean[] = [];

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const href = String(token.attrGet("href") ?? "");

    if (href.startsWith(WIKILINK_PREFIX)) {
      const target = decodeURIComponent(href.slice(WIKILINK_PREFIX.length));
      const resolvedUrl = ctx.resolveWikilink(target);
      if (resolvedUrl) {
        missingWikilinkStack.push(false);
        return (
          `<a class="wikilink" href="#/file?path=${encodeURIComponent(resolvedUrl)}" ` +
          `data-wikilink-url="${escapeHtml(resolvedUrl)}">${LINK_SVG}<span>`
        );
      }
      missingWikilinkStack.push(true);
      return `<span class="wikilink is-missing" title="未找到笔记：${escapeHtml(target)}">`;
    }

    missingWikilinkStack.push(false);
    if (/^https?:\/\//i.test(href)) {
      token.attrSet("target", "_blank");
      token.attrSet("rel", "noreferrer");
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  md.renderer.rules.link_close = (tokens, idx, options, env, self) => {
    const wasMissing = missingWikilinkStack.pop();
    if (wasMissing) return `</span>`;
    // Check if matching open was a resolved wikilink
    for (let j = idx - 1; j >= 0; j--) {
      if (tokens[j].type === "link_open") {
        const href = String(tokens[j].attrGet("href") ?? "");
        if (href.startsWith(WIKILINK_PREFIX)) return `</span></a>`;
        break;
      }
    }
    return defaultLinkClose(tokens, idx, options, env, self);
  };

  const html = md.render(processed);
  return { html, toc };
}
