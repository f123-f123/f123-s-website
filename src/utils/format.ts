import type { FileType } from "../types";

export function encodeUrlPath(p: string): string {
  return p.split("/").map(encodeURIComponent).join("/");
}

export function typeBadge(type: FileType): string {
  if (type === "pdf") return "PDF";
  if (type === "image") return "IMG";
  return "MD";
}

export function typeLabel(type: FileType): string {
  if (type === "pdf") return "PDF 文档";
  if (type === "image") return "图片素材";
  return "Markdown 笔记";
}

const SOURCE_LABELS: Record<string, string> = {
  obsidian: "Obsidian 本地库",
  同步: "云端同步",
  nutstore: "坚果云同步",
};

export function sourceLabel(src: string): string {
  if (SOURCE_LABELS[src]) return SOURCE_LABELS[src];
  return src.charAt(0).toUpperCase() + src.slice(1);
}

export function sourceShortLabel(src: string): string {
  if (src === "obsidian") return "Obsidian";
  if (src === "同步") return "同步库";
  return sourceLabel(src);
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function countWords(md: string): number {
  const plain = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[\[[^\]]*\]\]/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/[#>*_\-\[\]()|]/g, " ");
  const cjk = (plain.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const words = (plain.replace(/[\u4e00-\u9fff]/g, " ").match(/[A-Za-z0-9_]+/g) ?? []).length;
  return cjk + words;
}

export function estimateReadingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 320));
}
