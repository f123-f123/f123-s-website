import React, { Suspense, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type { OrganizedFile, UnifiedCourse } from "../types";
import { STUDY_CATEGORIES } from "../config/taxonomy";
import {
  countWords,
  encodeUrlPath,
  estimateReadingMinutes,
  formatBytes,
  formatDateTime,
  sourceShortLabel,
  typeLabel,
} from "../utils/format";

const MarkdownReader = React.lazy(() => import("../components/MarkdownReader"));

interface FilePreviewViewProps {
  file: OrganizedFile;
  course?: UnifiedCourse;
  allFiles: OrganizedFile[];
  from?: string;
  onBack: () => void;
  onOpenCourse: (courseId: string) => void;
  onOpenFile: (urlPath: string, from?: string) => void;
  onImageClick: (src: string, alt: string) => void;
}

const CAT_LABEL_MAP = Object.fromEntries(STUDY_CATEGORIES.map((c) => [c.id, c.shortLabel]));

export function FilePreviewView({
  file,
  course,
  allFiles,
  from,
  onBack,
  onOpenCourse,
  onOpenFile,
  onImageClick,
}: FilePreviewViewProps) {
  const [rawContent, setRawContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(file.type === "md");
  const [error, setError] = useState<string | null>(null);
  const [wide, setWide] = useState(false);
  const [progress, setProgress] = useState(0);

  const encoded = encodeUrlPath(file.urlPath);

  useEffect(() => {
    if (file.type !== "md") {
      setLoading(false);
      setRawContent(null);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setRawContent(null);
    setError(null);

    fetch(encoded, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((text) => {
        setRawContent(text);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError("文件加载失败，请确认本地笔记文件是否存在。");
        setLoading(false);
      });

    return () => controller.abort();
  }, [encoded, file.type]);

  useEffect(() => {
    if (file.type !== "md") {
      setProgress(0);
      return;
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [file.type, rawContent]);

  // Course-scoped image index: prioritize images from the SAME source as this md file first
  const courseImageIndex = useMemo(() => {
    const idx = new Map<string, string>();
    const courseImages = (course?.files ?? []).filter((f) => f.type === "image");
    // Put other sources first, then overwrite with same-source images so same-source wins
    const ordered = [
      ...courseImages.filter((f) => f.source !== file.source),
      ...courseImages.filter((f) => f.source === file.source),
    ];
    for (const f of ordered) {
      idx.set(f.fullName.toLowerCase(), f.urlPath);
      if (f.folder) idx.set(`${f.folder}/${f.fullName}`.toLowerCase(), f.urlPath);
    }
    return idx;
  }, [course, file.source]);

  const globalImageIndex = useMemo(() => {
    const idx = new Map<string, string>();
    for (const f of allFiles) {
      if (f.type === "image") {
        idx.set(f.fullName.toLowerCase(), f.urlPath);
      }
    }
    return idx;
  }, [allFiles]);

  // Resolve Obsidian [[wikilinks]] preferring the same source & same course first
  const resolveWikilink = useMemo(() => {
    const sameSourceNotes = new Map<string, string>();
    const courseNotes = new Map<string, string>();
    for (const f of course?.files ?? []) {
      if (f.type !== "image") {
        courseNotes.set(f.name.toLowerCase(), f.urlPath);
        courseNotes.set(f.fullName.toLowerCase(), f.urlPath);
        if (f.source === file.source) {
          sameSourceNotes.set(f.name.toLowerCase(), f.urlPath);
          sameSourceNotes.set(f.fullName.toLowerCase(), f.urlPath);
        }
      }
    }
    const globalNotes = new Map<string, string>();
    for (const f of allFiles) {
      if (f.type !== "image") {
        if (!globalNotes.has(f.name.toLowerCase())) {
          globalNotes.set(f.name.toLowerCase(), f.urlPath);
        }
        globalNotes.set(f.fullName.toLowerCase(), f.urlPath);
      }
    }
    return (target: string): string | null => {
      const key = target.trim().toLowerCase();
      const base = key.split("/").pop() ?? key;
      return (
        sameSourceNotes.get(key) ??
        sameSourceNotes.get(base) ??
        courseNotes.get(key) ??
        courseNotes.get(base) ??
        globalNotes.get(key) ??
        globalNotes.get(base) ??
        null
      );
    };
  }, [course, allFiles, file.source]);

  // Sibling docs inside the same study module of the same course
  const { prevFile, nextFile } = useMemo(() => {
    const siblings = (course?.files ?? []).filter(
      (f) => f.type !== "image" && f.category === file.category
    );
    const idx = siblings.findIndex((f) => f.urlPath === file.urlPath);
    return {
      prevFile: idx > 0 ? siblings[idx - 1] : null,
      nextFile: idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null,
    };
  }, [course, file.urlPath, file.category]);

  const wordStats = useMemo(() => {
    if (!rawContent) return null;
    const words = countWords(rawContent);
    return { words, minutes: estimateReadingMinutes(words) };
  }, [rawContent]);

  const backLabel =
    from === "pdfs"
      ? "返回 PDF 列表"
      : from === "gallery"
        ? "返回图表素材"
        : from === "home"
          ? "返回知识地图"
          : `返回 ${file.courseName}`;

  return (
    <div className="page-stack">
      {file.type === "md" && (
        <div className="reading-progress" aria-hidden="true">
          <div className="reading-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className="breadcrumb-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{backLabel}</span>
        </button>

        <nav className="breadcrumbs" aria-label="路径导航">
          <button type="button" onClick={() => onOpenCourse(file.courseId)}>
            {file.courseName}
          </button>
          <span>/</span>
          <span className="crumb-folder">{CAT_LABEL_MAP[file.category]}</span>
          <span>/</span>
          <span className="crumb-folder">{sourceShortLabel(file.source)}</span>
        </nav>
      </div>

      <header className="preview-header">
        <div className="preview-title-group">
          <div className="preview-badges">
            <span className={`type-pill pill-${file.type}`}>{typeLabel(file.type)}</span>
            <span className={`module-chip module-${file.category} is-static`}>
              {CAT_LABEL_MAP[file.category]}
            </span>
            {wordStats && (
              <span className="meta-inline">
                <Clock size={13} />
                约 {wordStats.minutes} 分钟 · {wordStats.words.toLocaleString()} 字
              </span>
            )}
            {file.size ? <span className="meta-inline">{formatBytes(file.size)}</span> : null}
            {file.updatedAt && <span className="meta-inline">更新于 {formatDateTime(file.updatedAt)}</span>}
          </div>
          <h1>{file.name}</h1>
        </div>

        <div className="preview-actions">
          {file.type === "md" && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setWide((w) => !w)}
              title={wide ? "切换为舒适阅读宽度" : "切换为宽屏阅读模式"}
            >
              {wide ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              <span>{wide ? "标准宽" : "宽屏"}</span>
            </button>
          )}
          {file.type === "md" ? (
            <a className="btn-primary" href={encoded} download={file.fullName}>
              <Download size={15} />
              <span>下载 MD</span>
            </a>
          ) : (
            <a className="btn-primary" href={encoded} target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              <span>新标签打开</span>
            </a>
          )}
        </div>
      </header>

      <div className="preview-body">
        {file.type === "md" && (
          <>
            {loading && <div className="empty-state">正在加载笔记内容…</div>}
            {error && <div className="empty-state">{error}</div>}
            {!loading && !error && rawContent !== null && (
              <Suspense fallback={<div className="empty-state">正在渲染 Markdown 与数学公式…</div>}>
                <MarkdownReader
                  rawMarkdown={rawContent}
                  mdUrlPath={file.urlPath}
                  courseImageIndex={courseImageIndex}
                  globalImageIndex={globalImageIndex}
                  resolveWikilink={resolveWikilink}
                  onOpenFile={(targetUrl) => onOpenFile(targetUrl, `course:${file.courseId}`)}
                  onImageClick={onImageClick}
                  wide={wide}
                />
              </Suspense>
            )}
          </>
        )}

        {file.type === "pdf" && (
          <div className="pdf-container">
            <iframe src={encoded} className="pdf-frame" title={file.name} />
          </div>
        )}

        {file.type === "image" && (
          <div className="image-preview">
            <img
              src={encoded}
              alt={file.name}
              onClick={() => onImageClick(encoded, file.name)}
              title="点击放大查看"
            />
          </div>
        )}
      </div>

      {(prevFile || nextFile) && (
        <nav className="pager-nav" aria-label="同模块上下文切换">
          {prevFile ? (
            <button
              type="button"
              className="pager-btn"
              onClick={() => onOpenFile(prevFile.urlPath, `course:${file.courseId}`)}
            >
              <ChevronLeft size={16} />
              <div>
                <small>上一篇 · {CAT_LABEL_MAP[file.category]}</small>
                <strong>{prevFile.name}</strong>
              </div>
            </button>
          ) : (
            <div />
          )}

          {nextFile ? (
            <button
              type="button"
              className="pager-btn pager-next"
              onClick={() => onOpenFile(nextFile.urlPath, `course:${file.courseId}`)}
            >
              <div>
                <small>下一篇 · {CAT_LABEL_MAP[file.category]}</small>
                <strong>{nextFile.name}</strong>
              </div>
              <ChevronRight size={16} />
            </button>
          ) : (
            <div />
          )}
        </nav>
      )}
    </div>
  );
}
