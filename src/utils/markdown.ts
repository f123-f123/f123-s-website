import type { TocHeading } from "../types";

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") || "section"
  );
}

export function makeSlugger() {
  const counts = new Map<string, number>();
  return (text: string): string => {
    const base = slugifyHeading(text);
    const n = counts.get(base) ?? 0;
    counts.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

function stripInlineMarkdown(s: string): string {
  return s
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function transformInlineObsidian(line: string): string {
  // Split by inline code spans so we never rewrite code like `a[[i]]`
  const segments = line.split(/(`[^`]*`)/g);
  return segments
    .map((seg, i) => {
      if (i % 2 === 1) return seg;
      // 1. Obsidian image embeds: ![[filename.png]] or ![[filename.png|450]]
      let out = seg.replace(
        /!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
        (_, rawFile: string, meta?: string) => {
          const filename = rawFile.trim();
          const alt = meta ? `${filename}|${meta.trim()}` : filename;
          return `![${alt}](<${filename}>)`;
        }
      );
      // 2. Obsidian wikilinks: [[Note]] or [[Note|Alias]]
      out = out.replace(
        /(?<!!)\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g,
        (_, target: string, alias?: string) => {
          const cleanTarget = target.trim();
          const label = (alias ?? cleanTarget).trim();
          return `[${label}](#__wikilink__/${encodeURIComponent(cleanTarget)})`;
        }
      );
      return out;
    })
    .join("");
}

/**
 * Preprocess Obsidian-flavored Markdown into standard Markdown while
 * protecting fenced code blocks and inline code spans.
 */
export function preprocessMarkdown(md: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  const out: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && trimmed.slice(marker.length).trim() === "") {
        inFence = false;
      }
      out.push(rawLine);
      continue;
    }

    if (inFence) {
      out.push(rawLine);
      continue;
    }

    // Prevent tab/4-space indented standalone Obsidian image embeds from becoming code blocks
    if (/^\s*!\[\[[^\]]+\]\]\s*$/.test(rawLine)) {
      const cleaned = transformInlineObsidian(trimmed);
      out.push("");
      out.push(cleaned);
      out.push("");
      continue;
    }

    out.push(transformInlineObsidian(rawLine));
  }

  return out.join("\n");
}

/**
 * Extract h1-h3 headings for Table of Contents, skipping fenced code blocks.
 */
export function extractToc(md: string): TocHeading[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const slug = makeSlugger();
  const headings: TocHeading[] = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (marker[0] === fenceChar && marker.length >= fenceLen && trimmed.slice(marker.length).trim() === "") {
        inFence = false;
      }
      continue;
    }
    if (inFence) continue;

    const m = trimmed.match(/^(#{1,3})\s+(.+?)\s*#*$/);
    if (!m) continue;
    const level = m[1].length;
    const text = stripInlineMarkdown(m[2]);
    if (!text) continue;
    headings.push({ id: slug(text), text, level });
  }

  return headings;
}

/**
 * Parse Obsidian alt/width metadata such as "Pasted image.png|312" -> { alt, width: 312 }
 */
export function parseObsidianAlt(alt?: string): { label: string; width?: number } {
  if (!alt) return { label: "" };
  const idx = alt.lastIndexOf("|");
  if (idx === -1) return { label: alt };
  const maybeWidth = alt.slice(idx + 1).trim();
  const match = maybeWidth.match(/^(\d+)(?:x\d+)?$/);
  if (match) {
    return {
      label: alt.slice(0, idx).trim(),
      width: Number(match[1]),
    };
  }
  return { label: alt };
}
