import {
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  GraduationCap,
  History,
  Image as ImageIcon,
  Layers3,
  NotebookText,
  Search,
  Trash2,
} from "lucide-react";
import type { FlatFile, Manifest, NavId, RecentItem } from "../types";
import { CourseCard } from "../components/CourseCard";
import { formatDate, sourceLabel, typeBadge } from "../utils/format";

interface HomeViewProps {
  manifest: Manifest | null;
  allFiles: FlatFile[];
  recent: RecentItem[];
  onClearRecent: () => void;
  onNav: (id: NavId) => void;
  onCourse: (courseId: string) => void;
  onFile: (urlPath: string, from?: string) => void;
  onOpenSearch: () => void;
  onOpenCoursesFiltered: (type: "md" | "pdf" | "all") => void;
}

export function HomeView({
  manifest,
  allFiles,
  recent,
  onClearRecent,
  onNav,
  onCourse,
  onFile,
  onOpenSearch,
  onOpenCoursesFiltered,
}: HomeViewProps) {
  const s = manifest?.stats;
  const sources = manifest ? [...new Set(manifest.courses.map((c) => c.source))] : [];

  const recentlyUpdated = [...allFiles]
    .filter((f) => f.type !== "image" && f.updatedAt)
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .slice(0, 6);

  return (
    <div className="page-stack">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-badge">
            <Layers3 size={14} />
            <span>个人计算机课程知识库</span>
          </div>
          <h1>把零散课程笔记整理成可检索、可复习的知识地图。</h1>
          <p>
            自动汇总本地 Obsidian 与同步目录中的 Markdown、PDF 与实验仿真图，支持数学公式、目录大纲与全局快捷检索。
          </p>
          <div className="hero-actions">
            <button type="button" className="btn-primary" onClick={() => onNav("courses")}>
              <BookOpen size={16} />
              <span>浏览全部课程</span>
            </button>
            <button type="button" className="btn-hero-search" onClick={onOpenSearch}>
              <Search size={15} />
              <span>搜索笔记或题库…</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>
        </div>

        <div className="hero-panel">
          <div className="hero-panel-label">同步数据源</div>
          {sources.length > 0 ? (
            sources.map((src) => {
              const count = manifest?.courses.filter((c) => c.source === src).length ?? 0;
              return (
                <div key={src} className="hero-source-row">
                  <span className="status-dot" />
                  <strong>{sourceLabel(src)}</strong>
                  <small>{count} 门课程</small>
                </div>
              );
            })
          ) : (
            <div className="hero-source-row">正在扫描同步目录…</div>
          )}
          {manifest?.generated && (
            <div className="hero-sync-time">索引生成于 {formatDate(manifest.generated)}</div>
          )}
        </div>
      </section>

      <section className="stats-grid" aria-label="知识库统计">
        <button type="button" className="stat-card" onClick={() => onNav("courses")}>
          <div className="stat-icon icon-courses">
            <GraduationCap size={19} />
          </div>
          <div className="stat-body">
            <span>课程目录</span>
            <strong>{s?.courses ?? "—"}</strong>
          </div>
        </button>

        <button type="button" className="stat-card" onClick={() => onOpenCoursesFiltered("md")}>
          <div className="stat-icon icon-md">
            <NotebookText size={19} />
          </div>
          <div className="stat-body">
            <span>Markdown 笔记</span>
            <strong>{s?.md ?? "—"}</strong>
          </div>
        </button>

        <button type="button" className="stat-card" onClick={() => onNav("pdfs")}>
          <div className="stat-icon icon-pdf">
            <FileText size={19} />
          </div>
          <div className="stat-body">
            <span>PDF 文档</span>
            <strong>{s?.pdf ?? "—"}</strong>
          </div>
        </button>

        <button type="button" className="stat-card" onClick={() => onNav("gallery")}>
          <div className="stat-icon icon-img">
            <ImageIcon size={19} />
          </div>
          <div className="stat-body">
            <span>图表与截图</span>
            <strong>{s?.image ?? "—"}</strong>
          </div>
        </button>
      </section>

      {recent.length > 0 && (
        <section className="panel-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Reading History</p>
              <h2>
                <History size={18} />
                最近阅读
              </h2>
            </div>
            <button type="button" className="text-action-btn" onClick={onClearRecent}>
              <Trash2 size={14} />
              <span>清空记录</span>
            </button>
          </div>
          <div className="quick-file-grid">
            {recent.slice(0, 4).map((item) => (
              <button
                key={item.urlPath}
                type="button"
                className="quick-file-card"
                onClick={() => onFile(item.urlPath, "home")}
              >
                <span className={`type-pill pill-${item.type}`}>{typeBadge(item.type)}</span>
                <div className="quick-file-info">
                  <strong>{item.name}</strong>
                  <small>{item.courseName}</small>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {recentlyUpdated.length > 0 && (
        <section className="panel-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Recently Updated</p>
              <h2>
                <Clock size={18} />
                最近更新的资料
              </h2>
            </div>
          </div>
          <div className="recent-list">
            {recentlyUpdated.map((f) => (
              <button
                key={f.urlPath}
                type="button"
                className="file-row"
                onClick={() => onFile(f.urlPath, "home")}
              >
                <span className={`type-pill pill-${f.type}`}>{typeBadge(f.type)}</span>
                <strong className="file-row-name">{f.name}</strong>
                <span className="file-row-course">{f.courseName}</span>
                <time className="file-row-date">{formatDate(f.updatedAt)}</time>
              </button>
            ))}
          </div>
        </section>
      )}

      {manifest && (
        <section className="panel-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Courses</p>
              <h2>全部课程一览</h2>
            </div>
            <button type="button" className="text-action-btn" onClick={() => onNav("courses")}>
              <span>筛选与搜索</span>
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="course-grid">
            {manifest.courses.map((c) => (
              <CourseCard key={c.id} course={c} onClick={() => onCourse(c.id)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
