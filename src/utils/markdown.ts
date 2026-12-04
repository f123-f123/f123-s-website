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

function stripYamlFrontmatter(md: string): string {
  return md.replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "");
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
 * Preprocess Obsidian-flavored Markdown into clean CommonMark/GFM while
 * protecting fenced code blocks and fixing common formatting pitfalls:
 * - Strips YAML frontmatter (prevents `---` Setext heading corruption)
 * - Replaces NBSP (\u00A0) and leading full-width spaces (\u3000) so `- ` lists & Mermaid parse cleanly
 * - Prevents `---` directly under text/blockquotes from turning them into Setext H2 headings
 * - Dedents orphan 4-space/tab indented `- ` list items so they render as lists instead of code blocks
 * - Normalizes standalone indented Obsidian `![[img.png|width]]` embeds and `[[wikilinks]]`
 */
export function preprocessMarkdown(md: string): string {
  const normalized = stripYamlFrontmatter(md.replace(/\r\n/g, "\n"));
  const lines = normalized.split("\n");
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let inList = false;

  const out: string[] = [];

  for (const rawLine of lines) {
    // Normalize non-breaking spaces everywhere (they break both `- ` lists and Mermaid syntax)
    const nbspClean = rawLine.replace(/\u00A0/g, " ");
    const trimmed = nbspClean.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);

    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (
        marker[0] === fenceChar &&
        marker.length >= fenceLen &&
        trimmed.slice(marker.length).trim() === ""
      ) {
        inFence = false;
      }
      out.push(nbspClean);
      continue;
    }

    if (inFence) {
      out.push(nbspClean);
      continue;
    }

    // Normalize leading full-width spaces outside fences
    let line = nbspClean.replace(/^[\u3000]+/, (m) => "  ".repeat(m.length));

    // Prevent tab/4-space indented standalone Obsidian image embeds from becoming code blocks
    if (/^\s*!\[\[[^\]]+\]\]\s*$/.test(line)) {
      const cleaned = transformInlineObsidian(line.trim());
      out.push("");
      out.push(cleaned);
      out.push("");
      continue;
    }

    // Prevent `---` immediately after a non-blank line from creating a Setext H2 heading
    if (/^\s*-{3,}\s*$/.test(line)) {
      const prev = out.length > 0 ? out[out.length - 1] : "";
      if (prev.trim() !== "") {
        out.push("");
      }
      inList = false;
      out.push("---");
      continue;
    }

    // Fix orphan indented list items (4+ spaces or leading tab when not inside a list)
    // which CommonMark would otherwise render as indented code blocks
    const orphanListMatch = line.match(/^(?:\t+| {4,})([-*+] |\d+[.)] )(.*)$/);
    if (orphanListMatch && !inList) {
      line = `${orphanListMatch[1]}${orphanListMatch[2]}`;
    }

    // Track whether we are inside a list block
    if (/^\s*([-*+] |\d+[.)] )/.test(line)) {
      inList = true;
    } else if (line.trim() !== "" && !/^(?: {2,}|\t)/.test(line)) {
      inList = false;
    }

    out.push(transformInlineObsidian(line));
  }

  return out.join("\n");
}

/**
 * Extract h1-h3 headings for Table of Contents, skipping YAML frontmatter and fenced code blocks.
 */
export function extractToc(md: string): TocHeading[] {
  const normalized = stripYamlFrontmatter(md.replace(/\r\n/g, "\n"));
  const lines = normalized.split("\n");
  const slug = makeSlugger();
  const headings: TocHeading[] = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.replace(/\u00A0/g, " ").trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
        fenceLen = marker.length;
      } else if (
        marker[0] === fenceChar &&
        marker.length >= fenceLen &&
        trimmed.slice(marker.length).trim() === ""
      ) {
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
