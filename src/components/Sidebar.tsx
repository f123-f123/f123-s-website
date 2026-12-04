import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  FileText,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { Manifest, NavId, Theme } from "../types";
import { sourceLabel } from "../utils/format";

interface SidebarProps {
  active: NavId;
  activeCourseId?: string;
  manifest: Manifest | null;
  theme: Theme;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onNav: (id: NavId) => void;
  onCourse: (id: string) => void;
}

export function Sidebar({
  active,
  activeCourseId,
  manifest,
  theme,
  mobileOpen,
  onCloseMobile,
  onToggleTheme,
  onOpenSearch,
  onNav,
  onCourse,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Close mobile drawer when Escape is pressed
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const sources = manifest ? [...new Set(manifest.courses.map((c) => c.source))] : [];

  function toggleSource(src: string) {
    setCollapsed((prev) => ({ ...prev, [src]: !prev[src] }));
  }

  function handleNav(id: NavId) {
    onNav(id);
    onCloseMobile();
  }

  function handleCourse(id: string) {
    onCourse(id);
    onCloseMobile();
  }

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />}
      <aside className={`sidebar ${mobileOpen ? "is-open" : ""}`}>
        <div className="sidebar-header">
          <button type="button" className="brand" onClick={() => handleNav("home")}>
            <div className="brand-mark">
              <Code2 size={20} />
            </div>
            <div className="brand-text">
              <p>CS Notes</p>
              <span>课程知识库</span>
            </div>
          </button>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label="关闭侧边栏"
          >
            <X size={18} />
          </button>
        </div>

        <button type="button" className="sidebar-search-trigger" onClick={() => { onCloseMobile(); onOpenSearch(); }}>
          <Search size={15} />
          <span>快速搜索笔记…</span>
          <kbd>Ctrl K</kbd>
        </button>

        <div className="sidebar-scroll">
          <nav className="nav-primary" aria-label="主导航">
            <button
              type="button"
              className={`nav-item ${active === "home" ? "active" : ""}`}
              onClick={() => handleNav("home")}
            >
              <Home size={16} />
              <span>总览首页</span>
            </button>
            <button
              type="button"
              className={`nav-item ${active === "courses" && !activeCourseId ? "active" : ""}`}
              onClick={() => handleNav("courses")}
            >
              <BookOpen size={16} />
              <span>全部课程</span>
              {manifest && <em className="nav-badge">{manifest.stats.courses}</em>}
            </button>
            <button
              type="button"
              className={`nav-item ${active === "pdfs" ? "active" : ""}`}
              onClick={() => handleNav("pdfs")}
            >
              <FileText size={16} />
              <span>PDF 文档</span>
              {manifest && <em className="nav-badge">{manifest.stats.pdf}</em>}
            </button>
            <button
              type="button"
              className={`nav-item ${active === "gallery" ? "active" : ""}`}
              onClick={() => handleNav("gallery")}
            >
              <ImageIcon size={16} />
              <span>图表素材</span>
              {manifest && <em className="nav-badge">{manifest.stats.image}</em>}
            </button>
          </nav>

          {sources.length > 0 && (
            <div className="nav-sources">
              {sources.map((src) => {
                const courses = manifest?.courses.filter((c) => c.source === src) ?? [];
                const isOpen = !collapsed[src];
                return (
                  <div key={src} className="nav-section">
                    <button
                      type="button"
                      className="nav-section-btn"
                      onClick={() => toggleSource(src)}
                      aria-expanded={isOpen}
                    >
                      <span className="nav-section-title">
                        <FolderKanban size={13} />
                        {sourceLabel(src)}
                      </span>
                      <span className="nav-section-right">
                        <small>{courses.length}</small>
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="nav-sub-list">
                        {courses.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className={`nav-sub-item ${activeCourseId === c.id ? "active" : ""}`}
                            onClick={() => handleCourse(c.id)}
                            title={`${c.name} (${c.files.length} 个文件)`}
                          >
                            <span className="nav-sub-name">{c.name}</span>
                            <small>{c.mdCount + c.pdfCount || c.imageCount}</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-stats">
            {manifest ? `${manifest.stats.md} 篇笔记 · ${manifest.stats.files} 文件` : "正在加载索引…"}
          </div>
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
            title={theme === "dark" ? "切换到浅色模式" : "切换到暗色模式"}
            aria-label={theme === "dark" ? "切换到浅色模式" : "切换到暗色模式"}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </aside>
    </>
  );
}
