import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { OrganizedFile } from "../types";
import { encodeUrlPath } from "../utils/format";

interface GalleryViewProps {
  allFiles: OrganizedFile[];
  onImageClick: (src: string, alt: string) => void;
  onOpenCourse: (courseId: string) => void;
}

export function GalleryView({ allFiles, onImageClick, onOpenCourse }: GalleryViewProps) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");

  const allImages = useMemo(() => allFiles.filter((f) => f.type === "image"), [allFiles]);
  const courseList = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const img of allImages) {
      const existing = map.get(img.courseId);
      if (existing) existing.count += 1;
      else map.set(img.courseId, { id: img.courseId, name: img.courseName, count: 1 });
    }
    return [...map.values()];
  }, [allImages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allImages.filter((f) => {
      if (courseFilter !== "all" && f.courseId !== courseFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.courseName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allImages, courseFilter, search]);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Visual Assets</p>
          <h1>图表与仿真素材</h1>
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            placeholder="搜索图片名或课程…"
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

      <div className="chip-row">
        <button
          type="button"
          className={`chip ${courseFilter === "all" ? "selected" : ""}`}
          onClick={() => setCourseFilter("all")}
        >
          全部 ({allImages.length})
        </button>
        {courseList.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${courseFilter === c.id ? "selected" : ""}`}
            onClick={() => setCourseFilter(c.id)}
          >
            {c.name} ({c.count})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">未找到符合条件的图片素材</div>
      ) : (
        <div className="gallery-grid">
          {filtered.map((img) => {
            const src = encodeUrlPath(img.urlPath);
            return (
              <figure key={img.urlPath} className="gallery-card">
                <button
                  type="button"
                  className="gallery-thumb"
                  onClick={() => onImageClick(src, `${img.courseName} · ${img.name}`)}
                >
                  <img src={src} alt={img.name} loading="lazy" />
                </button>
                <figcaption className="gallery-caption">
                  <strong title={img.name}>{img.name}</strong>
                  <button
                    type="button"
                    className="gallery-course-link"
                    onClick={() => onOpenCourse(img.courseId)}
                  >
                    {img.courseName}
                  </button>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </div>
  );
}
