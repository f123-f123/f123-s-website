import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { Course, Manifest } from "../types";
import { CourseCard } from "../components/CourseCard";
import { sourceLabel } from "../utils/format";

interface CoursesViewProps {
  manifest: Manifest | null;
  initialSource?: string;
  initialFilter?: "all" | "md" | "pdf" | "image";
  onCourse: (courseId: string) => void;
}

type SortKey = "default" | "files" | "updated";

export function CoursesView({
  manifest,
  initialSource,
  initialFilter = "all",
  onCourse,
}: CoursesViewProps) {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>(initialSource ?? "all");
  const [typeFilter, setTypeFilter] = useState<"all" | "md" | "pdf" | "image">(initialFilter);
  const [sortBy, setSortBy] = useState<SortKey>("default");

  const allSources = useMemo(
    () => (manifest ? [...new Set(manifest.courses.map((c) => c.source))] : []),
    [manifest]
  );

  const visibleSources = sourceFilter === "all" ? allSources : allSources.filter((s) => s === sourceFilter);

  function filterAndSort(courses: Course[]): Course[] {
    const q = search.trim().toLowerCase();
    const filtered = courses.filter((c) => {
      if (q) {
        const nameMatch = c.name.toLowerCase().includes(q);
        const fileMatch = c.files.some((f) => f.name.toLowerCase().includes(q));
        if (!nameMatch && !fileMatch) return false;
      }
      if (typeFilter === "md" && c.mdCount === 0) return false;
      if (typeFilter === "pdf" && c.pdfCount === 0) return false;
      if (typeFilter === "image" && c.imageCount === 0) return false;
      return true;
    });

    if (sortBy === "files") {
      return [...filtered].sort((a, b) => b.files.length - a.files.length);
    }
    if (sortBy === "updated") {
      return [...filtered].sort((a, b) => (b.latestUpdatedAt ?? "").localeCompare(a.latestUpdatedAt ?? ""));
    }
    return filtered;
  }

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Course Directory</p>
          <h1>全部课程</h1>
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            placeholder="搜索课程名或包含的笔记…"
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

      <div className="filter-toolbar">
        <div className="filter-group">
          <span className="filter-label">来源</span>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${sourceFilter === "all" ? "selected" : ""}`}
              onClick={() => setSourceFilter("all")}
            >
              全部
            </button>
            {allSources.map((src) => (
              <button
                key={src}
                type="button"
                className={`chip ${sourceFilter === src ? "selected" : ""}`}
                onClick={() => setSourceFilter(src)}
              >
                {sourceLabel(src)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">内容</span>
          <div className="chip-row">
            {(
              [
                ["all", "全部"],
                ["md", "含笔记"],
                ["pdf", "含 PDF"],
                ["image", "含图片"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`chip ${typeFilter === k ? "selected" : ""}`}
                onClick={() => setTypeFilter(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group filter-sort">
          <label className="filter-label" htmlFor="course-sort">
            排序
          </label>
          <select
            id="course-sort"
            className="select-control"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
          >
            <option value="default">默认顺序</option>
            <option value="updated">最近更新</option>
            <option value="files">文件数量</option>
          </select>
        </div>
      </div>

      {visibleSources.map((src) => {
        const list = filterAndSort((manifest?.courses ?? []).filter((c) => c.source === src));
        return (
          <section key={src} className="panel-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Source</p>
                <h2>{sourceLabel(src)}</h2>
              </div>
              <span className="section-count">{list.length} 门课程</span>
            </div>
            {list.length > 0 ? (
              <div className="course-grid">
                {list.map((c) => (
                  <CourseCard key={c.id} course={c} onClick={() => onCourse(c.id)} />
                ))}
              </div>
            ) : (
              <div className="empty-state">该来源下没有符合筛选条件的课程</div>
            )}
          </section>
        );
      })}
    </div>
  );
}
