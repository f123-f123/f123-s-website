import { useCallback, useEffect, useMemo, useState } from "react";
import { Code2, Menu, Moon, Search, Sun } from "lucide-react";
import type { FlatFile, Manifest, NavId } from "./types";
import { useTheme } from "./hooks/useTheme";
import { useHashRoute } from "./hooks/useHashRoute";
import { useRecentFiles } from "./hooks/useRecentFiles";
import { Sidebar } from "./components/Sidebar";
import { CommandPalette } from "./components/CommandPalette";
import { Lightbox } from "./components/Lightbox";
import { HomeView } from "./views/HomeView";
import { CoursesView } from "./views/CoursesView";
import { CourseDetailView } from "./views/CourseDetailView";
import { FilePreviewView } from "./views/FilePreviewView";
import { PdfListView } from "./views/PdfListView";
import { GalleryView } from "./views/GalleryView";

export function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  const { theme, toggleTheme } = useTheme();
  const { route, navigate } = useHashRoute();
  const { recent, recordVisit, clearRecent } = useRecentFiles();

  useEffect(() => {
    fetch("/notes-manifest.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: Manifest) => setManifest(data))
      .catch(() => setLoadError(true));
  }, []);

  // Global keyboard shortcut: Ctrl+K / Cmd+K to open quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Flatten all files with course context
  const allFiles = useMemo<FlatFile[]>(() => {
    if (!manifest) return [];
    return manifest.courses.flatMap((course) =>
      course.files.map((file) => ({
        ...file,
        courseId: course.id,
        courseName: course.name,
        source: course.source,
      }))
    );
  }, [manifest]);

  const fileMap = useMemo(() => {
    const map = new Map<string, FlatFile>();
    for (const f of allFiles) map.set(f.urlPath, f);
    return map;
  }, [allFiles]);

  const currentFile = route.id === "file" ? fileMap.get(route.urlPath) : undefined;
  const currentCourse =
    route.id === "course"
      ? manifest?.courses.find((c) => c.id === route.courseId)
      : currentFile
        ? manifest?.courses.find((c) => c.id === currentFile.courseId)
        : undefined;

  // Record file visit in reading history & update document title
  useEffect(() => {
    if (route.id === "file" && currentFile) {
      document.title = `${currentFile.name} · CS Notes`;
      recordVisit({
        urlPath: currentFile.urlPath,
        name: currentFile.name,
        type: currentFile.type,
        courseId: currentFile.courseId,
        courseName: currentFile.courseName,
      });
    } else if (route.id === "course" && currentCourse) {
      document.title = `${currentCourse.name} · CS Notes`;
    } else if (route.id === "courses") {
      document.title = "全部课程 · CS Notes";
    } else if (route.id === "pdfs") {
      document.title = "PDF 文档库 · CS Notes";
    } else if (route.id === "gallery") {
      document.title = "图表与仿真素材 · CS Notes";
    } else {
      document.title = "CS Notes · 计算机课程知识库";
    }
  }, [route, currentFile, currentCourse, recordVisit]);

  const handleNav = useCallback(
    (id: NavId) => {
      if (id === "home") navigate({ id: "home" });
      else if (id === "courses") navigate({ id: "courses" });
      else if (id === "pdfs") navigate({ id: "pdfs" });
      else if (id === "gallery") navigate({ id: "gallery" });
    },
    [navigate]
  );

  const handleOpenCourse = useCallback(
    (courseId: string) => navigate({ id: "course", courseId }),
    [navigate]
  );

  const handleOpenFile = useCallback(
    (urlPath: string, from?: string) => navigate({ id: "file", urlPath, from }),
    [navigate]
  );

  const handleBackFromFile = useCallback(() => {
    if (route.id !== "file") return;
    const origin = route.from;
    if (origin === "pdfs") {
      navigate({ id: "pdfs" });
    } else if (origin === "gallery") {
      navigate({ id: "gallery" });
    } else if (origin === "home") {
      navigate({ id: "home" });
    } else if (origin?.startsWith("course:")) {
      navigate({ id: "course", courseId: origin.slice("course:".length) });
    } else if (currentFile) {
      navigate({ id: "course", courseId: currentFile.courseId });
    } else {
      navigate({ id: "courses" });
    }
  }, [route, currentFile, navigate]);

  const activeNav: NavId =
    route.id === "pdfs" || (route.id === "file" && route.from === "pdfs")
      ? "pdfs"
      : route.id === "gallery" || (route.id === "file" && route.from === "gallery")
        ? "gallery"
        : route.id === "courses" || route.id === "course" || route.id === "file"
          ? "courses"
          : "home";

  const activeCourseId =
    route.id === "course" ? route.courseId : route.id === "file" ? currentFile?.courseId : undefined;

  return (
    <div className="app-shell">
      <Sidebar
        active={activeNav}
        activeCourseId={activeCourseId}
        manifest={manifest}
        theme={theme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setPaletteOpen(true)}
        onNav={handleNav}
        onCourse={handleOpenCourse}
      />

      <div className="main-column">
        <header className="mobile-header">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="打开导航菜单"
          >
            <Menu size={20} />
          </button>
          <button type="button" className="mobile-brand" onClick={() => handleNav("home")}>
            <Code2 size={18} />
            <span>CS Notes</span>
          </button>
          <div className="mobile-header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setPaletteOpen(true)}
              aria-label="快速搜索"
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label="切换主题"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="content">
          {loadError ? (
            <div className="empty-state">
              未能加载笔记索引 <code>/notes-manifest.json</code>，请确认已运行开发服务或构建命令。
            </div>
          ) : (
            <>
              {route.id === "home" && (
                <HomeView
                  manifest={manifest}
                  allFiles={allFiles}
                  recent={recent}
                  onClearRecent={clearRecent}
                  onNav={handleNav}
                  onCourse={handleOpenCourse}
                  onFile={handleOpenFile}
                  onOpenSearch={() => setPaletteOpen(true)}
                  onOpenCoursesFiltered={(type) => navigate({ id: "courses", filter: type })}
                />
              )}

              {route.id === "courses" && (
                <CoursesView
                  key={`${route.source ?? ""}-${route.filter ?? "all"}`}
                  manifest={manifest}
                  initialSource={route.source}
                  initialFilter={route.filter}
                  onCourse={handleOpenCourse}
                />
              )}

              {route.id === "course" && manifest && (
                currentCourse ? (
                  <CourseDetailView
                    key={currentCourse.id}
                    course={currentCourse}
                    onBack={() => navigate({ id: "courses" })}
                    onFile={handleOpenFile}
                    onImageClick={(src, alt) => setLightbox({ src, alt })}
                  />
                ) : (
                  <div className="empty-state">
                    未找到课程 <code>{route.courseId}</code>。
                  </div>
                )
              )}

              {route.id === "file" && manifest && (
                currentFile ? (
                  <FilePreviewView
                    key={currentFile.urlPath}
                    file={currentFile}
                    course={currentCourse}
                    allFiles={allFiles}
                    from={route.from}
                    onBack={handleBackFromFile}
                    onOpenCourse={handleOpenCourse}
                    onOpenFile={handleOpenFile}
                    onImageClick={(src, alt) => setLightbox({ src, alt })}
                  />
                ) : (
                  <div className="empty-state">
                    未找到文件 <code>{route.urlPath}</code>。
                  </div>
                )
              )}

              {route.id === "pdfs" && (
                <PdfListView allFiles={allFiles} onFile={handleOpenFile} />
              )}

              {route.id === "gallery" && (
                <GalleryView
                  allFiles={allFiles}
                  onImageClick={(src, alt) => setLightbox({ src, alt })}
                  onOpenCourse={handleOpenCourse}
                />
              )}
            </>
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        courses={manifest?.courses ?? []}
        files={allFiles}
        onClose={() => setPaletteOpen(false)}
        onSelectCourse={handleOpenCourse}
        onSelectFile={(urlPath) => handleOpenFile(urlPath)}
      />

      {lightbox && (
        <Lightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
