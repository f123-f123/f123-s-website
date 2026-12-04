import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CornerDownLeft, FileText, Image as ImageIcon, NotebookText, Search, X } from "lucide-react";
import type { Course, FlatFile } from "../types";
import { sourceShortLabel, typeBadge } from "../utils/format";

interface CommandPaletteProps {
  open: boolean;
  courses: Course[];
  files: FlatFile[];
  onClose: () => void;
  onSelectCourse: (courseId: string) => void;
  onSelectFile: (urlPath: string) => void;
}

type SearchResult =
  | { kind: "course"; id: string; title: string; subtitle: string; score: number }
  | { kind: "file"; urlPath: string; title: string; subtitle: string; fileType: FlatFile["type"]; score: number };

function scoreText(target: string, query: string): number {
  const t = target.toLowerCase();
  if (t === query) return 100;
  if (t.startsWith(query)) return 80;
  if (t.includes(query)) return 50;
  return 0;
}

export function CommandPalette({
  open,
  courses,
  files,
  onClose,
  onSelectCourse,
  onSelectFile,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();

    if (!q) {
      const topCourses: SearchResult[] = courses.slice(0, 5).map((c) => ({
        kind: "course",
        id: c.id,
        title: c.name,
        subtitle: `${sourceShortLabel(c.source)} · ${c.mdCount} 笔记 · ${c.pdfCount} PDF`,
        score: 10,
      }));
      const topFiles: SearchResult[] = files
        .filter((f) => f.type !== "image")
        .slice(0, 7)
        .map((f) => ({
          kind: "file",
          urlPath: f.urlPath,
          title: f.name,
          subtitle: `${f.courseName}${f.folder ? ` / ${f.folder}` : ""}`,
          fileType: f.type,
          score: 5,
        }));
      return [...topCourses, ...topFiles];
    }

    const items: SearchResult[] = [];
    for (const c of courses) {
      const s = Math.max(scoreText(c.name, q), scoreText(c.source, q) * 0.5);
      if (s > 0) {
        items.push({
          kind: "course",
          id: c.id,
          title: c.name,
          subtitle: `${sourceShortLabel(c.source)} · ${c.files.length} 个文件`,
          score: s + 10,
        });
      }
    }

    for (const f of files) {
      const s = Math.max(
        scoreText(f.name, q),
        scoreText(f.folder, q) * 0.6,
        scoreText(f.courseName, q) * 0.45
      );
      if (s > 0) {
        items.push({
          kind: "file",
          urlPath: f.urlPath,
          title: f.name,
          subtitle: `${f.courseName}${f.folder ? ` / ${f.folder}` : ""}`,
          fileType: f.type,
          score: f.type === "image" ? s - 15 : s,
        });
      }
    }

    return items.sort((a, b) => b.score - a.score).slice(0, 24);
  }, [query, courses, files]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        const item = results[activeIndex];
        onClose();
        if (item.kind === "course") onSelectCourse(item.id);
        else onSelectFile(item.urlPath);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, onClose, onSelectCourse, onSelectFile]);

  if (!open) return null;

  return (
    <div className="palette-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="全局快速搜索">
      <div className="palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <Search size={18} className="palette-search-icon" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索课程、Markdown 笔记、PDF 或图片文件名…"
            aria-label="搜索内容"
          />
          {query && (
            <button type="button" className="palette-clear-btn" onClick={() => setQuery("")} aria-label="清空">
              <X size={15} />
            </button>
          )}
          <kbd className="palette-esc">ESC</kbd>
        </div>

        <div className="palette-results">
          {results.length === 0 ? (
            <div className="palette-empty">未找到与 “{query}” 匹配的课程或文件</div>
          ) : (
            results.map((item, idx) => {
              const key = item.kind === "course" ? `c:${item.id}` : `f:${item.urlPath}`;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={key}
                  type="button"
                  className={`palette-item ${isSelected ? "is-selected" : ""}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onClose();
                    if (item.kind === "course") onSelectCourse(item.id);
                    else onSelectFile(item.urlPath);
                  }}
                >
                  <span className="palette-item-icon">
                    {item.kind === "course" ? (
                      <BookOpen size={15} />
                    ) : item.fileType === "pdf" ? (
                      <FileText size={15} />
                    ) : item.fileType === "image" ? (
                      <ImageIcon size={15} />
                    ) : (
                      <NotebookText size={15} />
                    )}
                  </span>
                  <span className="palette-item-body">
                    <strong>{item.title}</strong>
                    <small>{item.subtitle}</small>
                  </span>
                  <span className={`type-pill ${item.kind === "course" ? "pill-course" : `pill-${item.fileType}`}`}>
                    {item.kind === "course" ? "课程" : typeBadge(item.fileType)}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="palette-footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> 选择
          </span>
          <span>
            <CornerDownLeft size={12} /> 打开
          </span>
          <span>共索引 {courses.length} 门课程 · {files.length} 个文件</span>
        </div>
      </div>
    </div>
  );
}
