import {
  Clock,
  FileText,
  GraduationCap,
  History,
  Image as ImageIcon,
  NotebookText,
  Search,
  Trash2,
} from "lucide-react";
import type { NavId, OrganizedCatalog, RecentItem, StudyCategory } from "../types";
import { CourseCard } from "../components/CourseCard";
import { formatDate, typeBadge } from "../utils/format";

interface HomeViewProps {
  catalog: OrganizedCatalog;
  loaded: boolean;
  recent: RecentItem[];
  onClearRecent: () => void;
  onNav: (id: NavId) => void;
  onCourse: (courseId: string, category?: StudyCategory) => void;
  onFile: (urlPath: string, from?: string) => void;
  onOpenSearch: () => void;
}

export function HomeView({
  catalog,
  loaded,
  recent,
  onClearRecent,
  onNav,
  onCourse,
  onFile,
  onOpenSearch,
}: HomeViewProps) {
  const s = catalog.stats;

  const recentlyUpdated = [...catalog.files]
    .filter((f) => f.type !== "image" && f.updatedAt)
    .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
    .slice(0, 4);

  const hasRecent = recent.length > 0;

  return (
    <div className="page-stack">
      {/* Compact Workspace Banner */}
      <section className="workspace-banner">
        <div className="banner-main">
          <div>
            <p className="banner-kicker">CS NOTES · PERSONAL KNOWLEDGE MAP</p>
            <h1>计算机课程知识地图</h1>
            <p className="banner-sub">
              已自动合并 Obsidian 与同步目录中的同名学科，按<strong>学科板块 → 课程 → 学习模块（知识点 / 实验 / 真题）</strong>结构化整理。
            </p>
          </div>
          <button type="button" className="banner-search-btn" onClick={onOpenSearch}>
            <Search size={16} />
            <span>快速检索笔记、实验报告或历年真题…</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>

        <div className="banner-metrics" aria-label="知识库概览">
          <button type="button" className="metric-pill" onClick={() => onNav("courses")}>
            <GraduationCap size={16} />
            <div>
              <strong>{loaded ? s.courses : "—"}</strong>
              <span>规范课程</span>
            </div>
          </button>
          <button type="button" className="metric-pill" onClick={() => onNav("courses")}>
            <NotebookText size={16} />
            <div>
              <strong>{loaded ? s.md : "—"}</strong>
              <span>笔记文档</span>
            </div>
          </button>
          <button type="button" className="metric-pill" onClick={() => onNav("pdfs")}>
            <FileText size={16} />
            <div>
              <strong>{loaded ? s.pdf : "—"}</strong>
              <span>PDF 资料</span>
            </div>
          </button>
          <button type="button" className="metric-pill" onClick={() => onNav("gallery")}>
            <ImageIcon size={16} />
            <div>
              <strong>{loaded ? s.image : "—"}</strong>
              <span>图表仿真</span>
            </div>
          </button>
        </div>
      </section>

      {/* Main Hero Content: Structured Domain Map */}
      {catalog.domains.map((domain) => (
        <section key={domain.id} className={`domain-section domain-${domain.id}`}>
          <div className="domain-header">
            <span className="domain-index">{domain.indexLabel}</span>
            <div className="domain-titles">
              <h2>{domain.name}</h2>
              <p>{domain.subtitle}</p>
            </div>
            <span className="domain-count">{domain.courses.length} 门课程</span>
          </div>

          <div className="course-grid">
            {domain.courses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onOpen={(cat) => onCourse(course.id, cat)}
              />
            ))}
          </div>
        </section>
      ))}

      {/* Secondary Utility Strip: Recent Activity (Below the structured map so it never clutters first impression) */}
      {(hasRecent || recentlyUpdated.length > 0) && (
        <section className={`activity-grid ${hasRecent ? "two-col" : "one-col"}`}>
          {hasRecent && (
            <div className="activity-card">
              <div className="activity-head">
                <h3>
                  <History size={15} />
                  <span>最近阅读</span>
                </h3>
                <button type="button" className="activity-clear" onClick={onClearRecent}>
                  <Trash2 size={13} />
                  <span>清空</span>
                </button>
              </div>
              <div className="activity-list">
                {recent.slice(0, 4).map((item) => (
                  <button
                    key={item.urlPath}
                    type="button"
                    className="activity-row"
                    onClick={() => onFile(item.urlPath, "home")}
                  >
                    <span className={`type-pill pill-${item.type}`}>{typeBadge(item.type)}</span>
                    <strong>{item.name}</strong>
                    <small>{item.courseName}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {recentlyUpdated.length > 0 && (
            <div className="activity-card">
              <div className="activity-head">
                <h3>
                  <Clock size={15} />
                  <span>最近更新</span>
                </h3>
                {catalog.generated && <small>同步于 {formatDate(catalog.generated)}</small>}
              </div>
              <div className="activity-list">
                {recentlyUpdated.map((f) => (
                  <button
                    key={f.urlPath}
                    type="button"
                    className="activity-row"
                    onClick={() => onFile(f.urlPath, "home")}
                  >
                    <span className="course-code-mini">{f.courseCode}</span>
                    <strong>{f.name}</strong>
                    <time>{formatDate(f.updatedAt)}</time>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
