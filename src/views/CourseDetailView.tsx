import { useMemo, useState } from "react";
import { ArrowLeft, Folder, Image as ImageIcon, Search, X } from "lucide-react";
import type { Course, NoteFile } from "../types";
import { encodeUrlPath, formatBytes, formatDate, sourceLabel, typeBadge } from "../utils/format";

interface CourseDetailViewProps {
  course: Course;
  onBack: () => void;
  onFile: (urlPath: string, from?: string) => void;
  onImageClick: (src: string, alt: string) => void;
}

type ViewTab = "docs" | "images" | "all";

function groupByTopFolder(files: NoteFile[]): [string, NoteFile[]][] {
  const map = new Map<string, NoteFile[]>();
  for (const f of files) {
    const key = f.folder ? f.folder.split("/")[0] : "";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  return [...map.entries()].sort(([a], [b]) => {
    if (!a) return -1;
    if (!b) return 1;
    return a.localeCompare(b, "zh-CN");
  });
}

export function CourseDetailView({ course, onBack, onFile, onImageClick }: CourseDetailViewProps) {
  const hasDocs = course.mdCount + course.pdfCount > 0;
  const [tab, setTab] = useState<ViewTab>(hasDocs ? "docs" : "images");
  const [search, setSearch] = useState("");

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return course.files.filter((f) => {
      if (tab === "docs" && f.type === "image") return false;
      if (tab === "images" && f.type !== "image") return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.folder.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [course.files, tab, search]);

  const groups = useMemo(() => groupByTopFolder(filteredFiles), [filteredFiles]);

  return (
    <div className="page-stack">
      <div className="breadcrumb-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>返回课程列表</span>
        </button>
      </div>

      <header className="course-detail-head">
        <div className="course-detail-title">
          <span className="source-pill">{sourceLabel(course.source)}</span>
          <h1>{course.name}</h1>
          <div className="course-detail-stats">
            <span>共 {course.files.length} 个文件</span>
            {course.mdCount > 0 && <span>· {course.mdCount} 篇笔记</span>}
            {course.pdfCount > 0 && <span>· {course.pdfCount} 份 PDF</span>}
            {course.imageCount > 0 && <span>· {course.imageCount} 张图片</span>}
          </div>
        </div>

        <label className="search-box search-box-compact">
          <Search size={15} />
          <input
            placeholder="在当前课程内搜索…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button type="button" className="search-clear" onClick={() => setSearch("")} aria-label="清空">
              <X size={14} />
            </button>
          )}
        </label>
      </header>

      <div className="tab-bar" role="tablist">
        {hasDocs && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "docs"}
            className={`tab-btn ${tab === "docs" ? "selected" : ""}`}
            onClick={() => setTab("docs")}
          >
            文档笔记 ({course.mdCount + course.pdfCount})
          </button>
        )}
        {course.imageCount > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "images"}
            className={`tab-btn ${tab === "images" ? "selected" : ""}`}
            onClick={() => setTab("images")}
          >
            <ImageIcon size={14} />
            图表素材 ({course.imageCount})
          </button>
        )}
        {hasDocs && course.imageCount > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            className={`tab-btn ${tab === "all" ? "selected" : ""}`}
            onClick={() => setTab("all")}
          >
            全部文件 ({course.files.length})
          </button>
        )}
      </div>

      {filteredFiles.length === 0 ? (
        <div className="empty-state">当前筛选条件下没有文件</div>
      ) : tab === "images" ? (
        <div className="gallery-grid">
          {filteredFiles.map((f) => {
            const src = encodeUrlPath(f.urlPath);
            return (
              <figure key={f.urlPath} className="gallery-card">
                <button
                  type="button"
                  className="gallery-thumb"
                  onClick={() => onImageClick(src, f.name)}
                >
                  <img src={src} alt={f.name} loading="lazy" />
                </button>
                <figcaption className="gallery-caption">
                  <strong title={f.name}>{f.name}</strong>
                  <small>{f.folder || "根目录"}</small>
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <div className="chapter-grid">
          {groups.map(([folder, files]) => (
            <section key={folder || "__root__"} className="chapter-card">
              <div className="chapter-head">
                <div className="chapter-title">
                  <Folder size={16} />
                  <h3>{folder || "课程根目录"}</h3>
                </div>
                <span className="chapter-count">{files.length} 个文件</span>
              </div>
              <div className="chapter-files">
                {files.map((f) => (
                  <button
                    key={f.urlPath}
                    type="button"
                    className="file-row"
                    onClick={() => onFile(f.urlPath, `course:${course.id}`)}
                  >
                    <span className={`type-pill pill-${f.type}`}>{typeBadge(f.type)}</span>
                    <strong className="file-row-name">{f.name}</strong>
                    {f.folder && f.folder.includes("/") && (
                      <span className="file-row-subpath">{f.folder.split("/").slice(1).join("/")}</span>
                    )}
                    <span className="file-row-size">{formatBytes(f.size)}</span>
                    {f.updatedAt && <time className="file-row-date">{formatDate(f.updatedAt)}</time>}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
