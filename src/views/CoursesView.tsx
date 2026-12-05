import { useState } from "react";
import { Search, X } from "lucide-react";
import type { DomainId, OrganizedCatalog, StudyCategory, UnifiedCourse } from "../types";
import { STUDY_CATEGORIES } from "../config/taxonomy";
import { CourseCard } from "../components/CourseCard";

interface CoursesViewProps {
  catalog: OrganizedCatalog;
  initialDomain?: DomainId;
  initialCategory?: StudyCategory | "all";
  onCourse: (courseId: string, category?: StudyCategory) => void;
}

type SortKey = "default" | "docs" | "updated";

export function CoursesView({
  catalog,
  initialDomain,
  initialCategory = "all",
  onCourse,
}: CoursesViewProps) {
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState<DomainId | "all">(initialDomain ?? "all");
  const [categoryFilter, setCategoryFilter] = useState<StudyCategory | "all">(initialCategory);
  const [sortBy, setSortBy] = useState<SortKey>("default");

  const visibleDomains =
    domainFilter === "all"
      ? catalog.domains
      : catalog.domains.filter((d) => d.id === domainFilter);

  function filterAndSort(courses: UnifiedCourse[]): UnifiedCourse[] {
    const q = search.trim().toLowerCase();
    const filtered = courses.filter((c) => {
      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.files.some((f) => f.name.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (categoryFilter !== "all" && c.categoryCounts[categoryFilter] === 0) return false;
      return true;
    });

    if (sortBy === "docs") {
      return [...filtered].sort((a, b) => b.mdCount + b.pdfCount - (a.mdCount + a.pdfCount));
    }
    if (sortBy === "updated") {
      return [...filtered].sort((a, b) => b.latestUpdatedAt.localeCompare(a.latestUpdatedAt));
    }
    return filtered;
  }

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Course Index</p>
          <h1>课程索引与筛选</h1>
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            placeholder="按课程名、代号或笔记标题筛选…"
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
          <span className="filter-label">学科</span>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${domainFilter === "all" ? "selected" : ""}`}
              onClick={() => setDomainFilter("all")}
            >
              全部板块
            </button>
            {catalog.domains.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`chip ${domainFilter === d.id ? "selected" : ""}`}
                onClick={() => setDomainFilter(d.id)}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">模块</span>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${categoryFilter === "all" ? "selected" : ""}`}
              onClick={() => setCategoryFilter("all")}
            >
              全部
            </button>
            {STUDY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip ${categoryFilter === cat.id ? "selected" : ""}`}
                onClick={() => setCategoryFilter(cat.id)}
              >
                含{cat.shortLabel}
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
            <option value="default">学科顺序</option>
            <option value="updated">最近更新</option>
            <option value="docs">文档数量</option>
          </select>
        </div>
      </div>

      {visibleDomains.map((domain) => {
        const list = filterAndSort(domain.courses);
        return (
          <section key={domain.id} className={`domain-section domain-${domain.id}`}>
            <div className="domain-header">
              <span className="domain-index">{domain.indexLabel}</span>
              <div className="domain-titles">
                <h2>{domain.name}</h2>
                <p>{domain.subtitle}</p>
              </div>
              <span className="domain-count">{list.length} 门课程</span>
            </div>
            {list.length > 0 ? (
              <div className="course-grid">
                {list.map((c) => (
                  <CourseCard
                    key={c.id}
                    course={c}
                    onOpen={(cat) => onCourse(c.id, cat ?? (categoryFilter === "all" ? undefined : categoryFilter))}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">该学科板块下没有符合条件的课程</div>
            )}
          </section>
        );
      })}
    </div>
  );
}
