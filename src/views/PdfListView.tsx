import { useMemo, useState } from "react";
import { ExternalLink, Search, X } from "lucide-react";
import type { OrganizedFile } from "../types";
import { encodeUrlPath, formatBytes, formatDate } from "../utils/format";

interface PdfListViewProps {
  allFiles: OrganizedFile[];
  onFile: (urlPath: string, from?: string) => void;
}

export function PdfListView({ allFiles, onFile }: PdfListViewProps) {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");

  const allPdfs = useMemo(() => allFiles.filter((f) => f.type === "pdf"), [allFiles]);
  const courseNames = useMemo(() => [...new Set(allPdfs.map((p) => p.courseName))], [allPdfs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPdfs.filter((f) => {
      if (courseFilter !== "all" && f.courseName !== courseFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.courseName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allPdfs, courseFilter, search]);

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Document Library</p>
          <h1>PDF 文档库</h1>
        </div>
        <label className="search-box">
          <Search size={16} />
          <input
            placeholder="搜索 PDF 文件名或课程…"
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

      {courseNames.length > 1 && (
        <div className="chip-row">
          <button
            type="button"
            className={`chip ${courseFilter === "all" ? "selected" : ""}`}
            onClick={() => setCourseFilter("all")}
          >
            全部 ({allPdfs.length})
          </button>
          {courseNames.map((name) => (
            <button
              key={name}
              type="button"
              className={`chip ${courseFilter === name ? "selected" : ""}`}
              onClick={() => setCourseFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">未找到符合条件的 PDF 文档</div>
      ) : (
        <div className="chapter-card">
          <div className="chapter-files">
            {filtered.map((f) => (
              <div key={f.urlPath} className="file-row-wrap">
                <button
                  type="button"
                  className="file-row"
                  onClick={() => onFile(f.urlPath, "pdfs")}
                >
                  <span className="type-pill pill-pdf">PDF</span>
                  <strong className="file-row-name">{f.name}</strong>
                  <span className="file-row-course">{f.courseName}</span>
                  <span className="file-row-size">{formatBytes(f.size)}</span>
                  {f.updatedAt && <time className="file-row-date">{formatDate(f.updatedAt)}</time>}
                </button>
                <a
                  href={encodeUrlPath(f.urlPath)}
                  target="_blank"
                  rel="noreferrer"
                  className="row-ext-link"
                  title="在新标签页打开"
                >
                  <ExternalLink size={15} />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
