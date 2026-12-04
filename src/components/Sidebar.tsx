import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  FileText,
  Home,
  Image as ImageIcon,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { NavId, OrganizedCatalog, Theme } from "../types";

interface SidebarProps {
  active: NavId;
  activeCourseId?: string;
  catalog: OrganizedCatalog;
  loaded: boolean;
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
  catalog,
  loaded,
  theme,
  mobileOpen,
  onCloseMobile,
  onToggleTheme,
  onOpenSearch,
  onNav,
  onCourse,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  function toggleDomain(id: string) {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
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

        <button
          type="button"
          className="sidebar-search-trigger"
          onClick={() => {
            onCloseMobile();
            onOpenSearch();
          }}
        >
          <Search size={15} />
          <span>搜索笔记或课程…</span>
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
              <span>知识地图</span>
            </button>
            <button
              type="button"
              className={`nav-item ${active === "courses" && !activeCourseId ? "active" : ""}`}
              onClick={() => handleNav("courses")}
            >
              <BookOpen size={16} />
              <span>课程索引</span>
              {loaded && <em className="nav-badge">{catalog.stats.courses}</em>}
            </button>
            <button
              type="button"
              className={`nav-item ${active === "pdfs" ? "active" : ""}`}
              onClick={() => handleNav("pdfs")}
            >
              <FileText size={16} />
              <span>PDF 文档</span>
              {loaded && <em className="nav-badge">{catalog.stats.pdf}</em>}
            </button>
            <button
              type="button"
              className={`nav-item ${active === "gallery" ? "active" : ""}`}
              onClick={() => handleNav("gallery")}
            >
              <ImageIcon size={16} />
              <span>图表素材</span>
              {loaded && <em className="nav-badge">{catalog.stats.image}</em>}
            </button>
          </nav>

          {catalog.domains.length > 0 && (
            <div className="nav-sources">
              {catalog.domains.map((domain) => {
                const isOpen = !collapsed[domain.id];
                return (
                  <div key={domain.id} className="nav-section">
                    <button
                      type="button"
                      className="nav-section-btn"
                      onClick={() => toggleDomain(domain.id)}
                      aria-expanded={isOpen}
                    >
                      <span className="nav-section-title">
                        <span className="nav-domain-idx">{domain.indexLabel}</span>
                        {domain.name}
                      </span>
                      <span className="nav-section-right">
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="nav-sub-list">
                        {domain.courses.map((c) => {
                          const docCount = c.mdCount + c.pdfCount;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className={`nav-sub-item ${activeCourseId === c.id ? "active" : ""}`}
                              onClick={() => handleCourse(c.id)}
                              title={`${c.name}（${docCount} 篇文档 · ${c.imageCount} 张图）`}
                            >
                              <span className="nav-course-code">{c.code}</span>
                              <span className="nav-sub-name">{c.name}</span>
                              <small>{docCount || c.imageCount}</small>
                            </button>
                          );
                        })}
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
            {loaded ? `${catalog.stats.courses} 门课 · ${catalog.stats.md + catalog.stats.pdf} 文档` : "正在加载索引…"}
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
