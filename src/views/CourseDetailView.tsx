import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  FileCheck2,
  FlaskConical,
  Folder,
  Image as ImageIcon,
  Layers,
  Search,
  X,
} from "lucide-react";
import type { OrganizedFile, StudyCategory, UnifiedCourse } from "../types";
import { STUDY_CATEGORIES } from "../config/taxonomy";
import { encodeUrlPath, formatBytes, formatDate, sourceShortLabel, typeBadge } from "../utils/format";

interface CourseDetailViewProps {
  course: UnifiedCourse;
  initialCategory?: StudyCategory;
  onBack: () => void;
  onFile: (urlPath: string, from?: string) => void;
  onImageClick: (src: string, alt: string) => void;
}

type ViewMode = "modules" | "folders" | "images";

function categoryIcon(cat: StudyCategory) {
  if (cat === "notes") return <BookOpen size={16} />;
  if (cat === "labs") return <FlaskConical size={16} />;
  if (cat === "exams") return <FileCheck2 size={16} />;
  return <BookMarked size={16} />;
}

function groupByRawFolder(files: OrganizedFile[]): [string, OrganizedFile[]][] {
  const map = new Map<string, OrganizedFile[]>();
  for (const f of files) {
    const key = `${sourceShortLabel(f.source)} / ${f.rawFolder}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, "zh-CN"));
}

export function CourseDetailView({
  course,
  initialCategory,
  onBack,
  onFile,
  onImageClick,
}: CourseDetailViewProps) {
  const hasDocs = course.mdCount + course.pdfCount > 0;
  const [mode, setMode] = useState<ViewMode>(hasDocs ? "modules" : "images");
  const [activeCategory, setActiveCategory] = useState<StudyCategory | "all">(initialCategory ?? "all");
  const [search, setSearch] = useState("");

  const hasMultipleSources = course.sources.length > 1;
  const nonImageFiles = useMemo(() => course.files.filter((f) => f.type !== "image"), [course.files]);
  const imageFiles = useMemo(() => course.files.filter((f) => f.type === "image"), [course.files]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nonImageFiles.filter((f) => {
      if (mode === "modules" && activeCategory !== "all" && f.category !== activeCategory) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.rawFolder.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [nonImageFiles, mode, activeCategory, search]);

  const filteredImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return imageFiles.filter(
      (f) => !q || f.name.toLowerCase().includes(q) || f.rawFolder.toLowerCase().includes(q)
    );
  }, [imageFiles, search]);

  const moduleGroups = useMemo(() => {
    return STUDY_CATEGORIES.map((meta) => ({
      meta,
      files: filteredDocs.filter((f) => f.category === meta.id),
    })).filter((g) => g.files.length > 0);
  }, [filteredDocs]);

  const folderGroups = useMemo(() => groupByRawFolder(filteredDocs), [filteredDocs]);

  const availableCategories = STUDY_CATEGORIES.filter((c) => course.categoryCounts[c.id] > 0);

  return (
    <div className="page-stack">
      <div className="breadcrumb-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>返回知识地图</span>
        </button>
        {hasMultipleSources && (
          <span className="merge-note">
            已自动整合：{course.sources.map(sourceShortLabel).join(" + ")}
          </span>
        )}
      </div>

      <header className="course-detail-head">
        <div className="course-detail-title">
          <div className="course-head-badges">
            <span className="course-code-badge">{course.code}</span>
            <span className="course-detail-count">
              {course.mdCount} 笔记 · {course.pdfCount} PDF
              {course.imageCount > 0 ? ` · ${course.imageCount} 图表` : ""}
            </span>
          </div>
          <h1>{course.name}</h1>
          <p className="course-detail-desc">{course.description}</p>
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

      <div className="course-controls-bar">
        <div className="tab-bar" role="tablist">
          {hasDocs && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "modules"}
                className={`tab-btn ${mode === "modules" ? "selected" : ""}`}
                onClick={() => setMode("modules")}
              >
                <Layers size={14} />
                <span>按学习模块 ({nonImageFiles.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "folders"}
                className={`tab-btn ${mode === "folders" ? "selected" : ""}`}
                onClick={() => setMode("folders")}
              >
                <Folder size={14} />
                <span>按原始目录</span>
              </button>
            </>
          )}
          {course.imageCount > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === "images"}
              className={`tab-btn ${mode === "images" ? "selected" : ""}`}
              onClick={() => setMode("images")}
            >
              <ImageIcon size={14} />
              <span>图表素材 ({course.imageCount})</span>
            </button>
          )}
        </div>

        {mode === "modules" && availableCategories.length > 1 && (
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${activeCategory === "all" ? "selected" : ""}`}
              onClick={() => setActiveCategory("all")}
            >
              全部模块
            </button>
            {availableCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip ${activeCategory === cat.id ? "selected" : ""}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.shortLabel} ({course.categoryCounts[cat.id]})
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === "images" ? (
        filteredImages.length === 0 ? (
          <div className="empty-state">没有匹配的图表素材</div>
        ) : (
          <div className="gallery-grid">
            {filteredImages.map((f) => {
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
                    <small>{f.rawFolder}</small>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )
      ) : mode === "modules" ? (
        moduleGroups.length === 0 ? (
          <div className="empty-state">当前筛选条件下没有资料</div>
        ) : (
          <div className="chapter-grid">
            {moduleGroups.map(({ meta, files }) => (
              <section key={meta.id} className="chapter-card">
                <div className="chapter-head">
                  <div className="chapter-title-stack">
                    <div className={`chapter-title cat-title-${meta.id}`}>
                      {categoryIcon(meta.id)}
                      <h3>{meta.label}</h3>
                    </div>
                    <p className="chapter-desc">{meta.description}</p>
                  </div>
                  <span className="chapter-count">{files.length} 篇</span>
                </div>
                <div className="chapter-files">
                  {files.map((f) => (
                    <button
                      key={f.urlPath}
                      type="button"
                      className="file-row"
                      onClick={() => onFile(f.urlPath, `course:${course.id}`)}
                      title={`${sourceShortLabel(f.source)} / ${f.rawFolder}/${f.fullName}`}
                    >
                      <span className={`type-pill pill-${f.type}`}>{typeBadge(f.type)}</span>
                      <strong className="file-row-name">{f.name}</strong>
                      {hasMultipleSources && (
                        <span className="file-row-source">{sourceShortLabel(f.source)}</span>
                      )}
                      {f.folder && <span className="file-row-subpath">{f.folder}</span>}
                      <span className="file-row-size">{formatBytes(f.size)}</span>
                      {f.updatedAt && <time className="file-row-date">{formatDate(f.updatedAt)}</time>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      ) : folderGroups.length === 0 ? (
        <div className="empty-state">当前筛选条件下没有资料</div>
      ) : (
        <div className="chapter-grid">
          {folderGroups.map(([folderLabel, files]) => (
            <section key={folderLabel} className="chapter-card">
              <div className="chapter-head">
                <div className="chapter-title">
                  <Folder size={16} />
                  <h3>{folderLabel}</h3>
                </div>
                <span className="chapter-count">{files.length} 篇</span>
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
