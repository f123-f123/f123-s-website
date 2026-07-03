import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import "katex/dist/katex.min.css";
import {
  Code2, Library, FileText, Search,
  GraduationCap, Layers3, Sparkles, ArrowLeft,
  ExternalLink, Download, Home, ChevronDown, ChevronRight,
} from "lucide-react";
import "./styles.css";

// ---- Types ----

type FileType = "md" | "pdf" | "image";

interface NoteFile {
  name: string;
  fullName: string;
  urlPath: string;
  type: FileType;
  folder: string;
}

interface Course {
  id: string;
  name: string;
  source: string;
  mdCount: number;
  pdfCount: number;
  imageCount: number;
  files: NoteFile[];
}

interface Manifest {
  generated: string;
  stats: { courses: number; files: number; md: number; pdf: number; image: number };
  courses: Course[];
}

type NavId = "home" | "courses" | "pdfs";

type Page =
  | { id: "home" }
  | { id: "courses" }
  | { id: "course"; courseId: string }
  | { id: "file"; urlPath: string; type: FileType; name: string }
  | { id: "pdfs" };

// ---- Helpers ----

function encodeUrlPath(p: string) {
  return p.split("/").map(encodeURIComponent).join("/");
}

function typeBadge(type: FileType) {
  if (type === "pdf") return "PDF";
  if (type === "image") return "IMG";
  return "MD";
}

// Convert Obsidian ![[img.png]] / ![[img.png|200]] to standard Markdown.
// Angle brackets in the URL allow filenames with spaces: ![alt](<name>)
function preprocessMarkdown(md: string): string {
  return md.replace(
    /!\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g,
    (_, filename: string) => `![${filename}](<${filename.trim()}>)`
  );
}

// Build a custom <img> component.
// imageIndex: fullName.toLowerCase() → urlPath, built from the manifest.
// This handles Obsidian's "attachments/" pattern where images live in a
// subdirectory but are referenced by filename only.
function makeImgComponent(mdUrlPath: string, imageIndex: Map<string, string>) {
  const baseDir = mdUrlPath.split("/").slice(0, -1).join("/");
  return function Img({ src, alt }: React.ImgHTMLAttributes<HTMLImageElement>) {
    if (!src) return null;
    if (src.startsWith("http") || src.startsWith("/")) {
      return <img src={src} alt={alt ?? ""} style={{ maxWidth: "100%", height: "auto", borderRadius: 8 }} />;
    }
    // remark percent-encodes angle-bracket URLs; decode to get raw filename.
    const rawName = decodeURIComponent(src);
    // 1. Try manifest index (covers attachments/ and other subdirectories)
    const indexed = imageIndex.get(rawName.toLowerCase());
    if (indexed) {
      return <img src={encodeUrlPath(indexed)} alt={alt ?? ""} style={{ maxWidth: "100%", height: "auto", borderRadius: 8 }} />;
    }
    // 2. Fall back to same directory as the md file
    const resolved = encodeUrlPath(`${baseDir}/${rawName}`);
    return <img src={resolved} alt={alt ?? ""} style={{ maxWidth: "100%", height: "auto", borderRadius: 8 }} />;
  };
}

function groupByTopFolder(files: NoteFile[]): [string, NoteFile[]][] {
  const map = new Map<string, NoteFile[]>();
  for (const f of files) {
    const key = f.folder ? f.folder.split("/")[0] : "";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

const SOURCE_META = {
  nutstore: { label: "坚果云 Nutstore", icon: Library },
  obsidian: { label: "Obsidian", icon: Library },
} as const;

// ---- Sidebar ----

function Sidebar({ active, onNav, manifest, onCourse, activeCourseId }: {
  active: NavId;
  onNav: (id: NavId) => void;
  manifest: Manifest | null;
  onCourse: (id: string) => void;
  activeCourseId?: string;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({ nutstore: true, obsidian: true });

  function toggle(src: string) {
    setOpen((prev) => ({ ...prev, [src]: !prev[src] }));
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Code2 size={22} /></div>
        <div><p>CS Notes</p><span>course knowledge base</span></div>
      </div>
      <nav className="nav-list">
        <a className={active === "home" ? "active" : ""} onClick={() => onNav("home")} style={{ cursor: "pointer" }}>
          <Home size={18} />Home
        </a>

        {(["nutstore", "obsidian"] as const).map((src) => {
          const courses = manifest?.courses.filter((c) => c.source === src) ?? [];
          const { label } = SOURCE_META[src];
          return (
            <div key={src} className="nav-section">
              <button className="nav-section-btn" onClick={() => toggle(src)}>
                <span><Library size={15} />{label}</span>
                {open[src] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              {open[src] && (
                <div className="nav-sub-list">
                  {courses.map((c) => (
                    <a
                      key={c.id}
                      className={activeCourseId === c.id ? "active" : ""}
                      onClick={() => onCourse(c.id)}
                    >
                      {c.name}
                    </a>
                  ))}
                  {courses.length === 0 && (
                    <a style={{ opacity: 0.5, cursor: "default" }}>No courses</a>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <a className={active === "pdfs" ? "active" : ""} onClick={() => onNav("pdfs")} style={{ cursor: "pointer" }}>
          <FileText size={18} />PDFs
        </a>
      </nav>
    </aside>
  );
}

// ---- TopBar ----

function TopBar({ title, sub, search, onSearch }: {
  title: string; sub?: string; search?: string; onSearch?: (v: string) => void;
}) {
  return (
    <header className="topbar">
      <div>
        {sub && <p className="eyebrow">{sub}</p>}
        <h1>{title}</h1>
      </div>
      {onSearch !== undefined && (
        <label className="search-box">
          <Search size={18} />
          <input placeholder="Search…" value={search ?? ""} onChange={(e) => onSearch(e.target.value)} />
        </label>
      )}
    </header>
  );
}

// ---- Course Card ----

function CourseCard({ course, onClick }: { course: Course; onClick: () => void }) {
  return (
    <div className="course-card" onClick={onClick}>
      <div className="course-head">
        <div>
          <p>{course.source}</p>
          <h3>{course.name}</h3>
        </div>
        <span>{course.files.length}</span>
      </div>
      <p className="course-summary">
        {[
          course.mdCount > 0 && `${course.mdCount} notes`,
          course.pdfCount > 0 && `${course.pdfCount} PDFs`,
          course.imageCount > 0 && `${course.imageCount} images`,
        ].filter(Boolean).join(" · ")}
      </p>
      <div className="course-type-badges">
        {course.mdCount > 0 && <span>MD</span>}
        {course.pdfCount > 0 && <span>PDF</span>}
        {course.imageCount > 0 && <span>IMG</span>}
      </div>
    </div>
  );
}

// ---- Home View ----

function HomeView({ manifest, onNav, onCourse }: {
  manifest: Manifest | null; onNav: (id: NavId) => void; onCourse: (id: string) => void;
}) {
  const s = manifest?.stats;
  return (
    <>
      <TopBar title="Course Notes" sub="Computer Science Notebook" />
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Knowledge Base</p>
          <h2>Turn scattered materials into a clear, reviewable CS learning map.</h2>
          <p>Notes from Obsidian and Nutstore are auto-categorized by course.</p>
          <div className="hero-actions">
            <a onClick={() => onNav("courses")} style={{ cursor: "pointer" }}>Browse Courses</a>
            <a className="secondary" onClick={() => onNav("pdfs")} style={{ cursor: "pointer" }}>View PDFs</a>
          </div>
        </div>
        <div className="hero-board">
          <div className="board-row strong"><Layers3 size={18} />Obsidian Vault</div>
          <div className="board-row">Nutstore Sync Folder</div>
        </div>
      </section>
      <section className="stats-grid">
        <article className="stat-card" onClick={() => onNav("courses")} style={{ cursor: "pointer" }}>
          <div><GraduationCap size={20} /></div><p>Courses</p><strong>{s?.courses ?? "—"}</strong>
        </article>
        <article className="stat-card">
          <div><FileText size={20} /></div><p>Markdown</p><strong>{s?.md ?? "—"}</strong>
        </article>
        <article className="stat-card">
          <div><Sparkles size={20} /></div><p>Images</p><strong>{s?.image ?? "—"}</strong>
        </article>
        <article className="stat-card" onClick={() => onNav("pdfs")} style={{ cursor: "pointer" }}>
          <div><Sparkles size={20} /></div><p>Total Files</p><strong>{s?.files ?? "—"}</strong>
        </article>
      </section>
      {manifest && (
        <>
          <div className="section-heading">
            <div><p className="eyebrow">Courses</p><h2 style={{ margin: 0 }}>Browse All</h2></div>
          </div>
          <div className="course-grid">
            {manifest.courses.slice(0, 6).map((c) => (
              <CourseCard key={c.id} course={c} onClick={() => onCourse(c.id)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

// ---- Courses View ----

const SOURCE_LABELS: Record<string, string> = {
  nutstore: "坚果云 (Nutstore)",
  obsidian: "Obsidian",
};

function CoursesView({ manifest, onCourse }: { manifest: Manifest | null; onCourse: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "md" | "pdf">("all");

  function filterCourse(c: Course) {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "md" && c.mdCount === 0) return false;
    if (filter === "pdf" && c.pdfCount === 0) return false;
    return true;
  }

  const sources = ["nutstore", "obsidian"] as const;

  return (
    <>
      <TopBar title="Courses" sub="All Courses" search={search} onSearch={setSearch} />
      <div className="section-heading" style={{ marginBottom: 0 }}>
        <div />
        <div className="tag-row">
          {(["all", "md", "pdf"] as const).map((f) => (
            <button key={f} className={filter === f ? "selected" : ""} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {sources.map((source) => {
        const courses = (manifest?.courses ?? []).filter((c) => c.source === source && filterCourse(c));
        if (!manifest) return null;
        return (
          <div key={source}>
            <div className="section-heading">
              <div>
                <p className="eyebrow">Source</p>
                <h2 style={{ margin: 0 }}>{SOURCE_LABELS[source]}</h2>
              </div>
              <span style={{ color: "#698179", fontSize: 14 }}>{courses.length} courses</span>
            </div>
            {courses.length > 0 ? (
              <div className="course-grid" style={{ marginTop: 16 }}>
                {courses.map((c) => <CourseCard key={c.id} course={c} onClick={() => onCourse(c.id)} />)}
              </div>
            ) : (
              <div className="empty-state">No courses found.</div>
            )}
          </div>
        );
      })}
    </>
  );
}

// ---- Course Detail View ----

function CourseDetailView({ course, onBack, onFile }: {
  course: Course; onBack: () => void;
  onFile: (urlPath: string, type: FileType, name: string) => void;
}) {
  // Images are embedded in md files; hide them from the file list
  const browseableFiles = course.files.filter((f) => f.type !== "image");
  const groups = groupByTopFolder(browseableFiles);

  return (
    <>
      <button className="back-btn" onClick={onBack}><ArrowLeft size={16} />Courses</button>
      <div className="course-detail-head">
        <div>
          <h1>{course.name}</h1>
          <span>{course.source} · {course.files.length} files</span>
        </div>
        <div className="course-type-badges">
          {course.mdCount > 0 && <span>{course.mdCount} MD</span>}
          {course.pdfCount > 0 && <span>{course.pdfCount} PDF</span>}
          {course.imageCount > 0 && <span>{course.imageCount} IMG</span>}
        </div>
      </div>
      <div className="chapter-grid">
        {groups.map(([folder, files]) => (
          <div key={folder || "__root__"} className="chapter-card">
            <div className="chapter-head">
              <h3>{folder || "Root"}</h3>
              <span>{files.length} files</span>
              <div className="chapter-types">
                {files.some((f) => f.type === "md") && <span>MD</span>}
                {files.some((f) => f.type === "pdf") && <span>PDF</span>}
                {files.some((f) => f.type === "image") && <span>IMG</span>}
              </div>
            </div>
            <div className="chapter-files">
              {files.map((f) => (
                <button key={f.urlPath} className="file-row" onClick={() => onFile(f.urlPath, f.type, f.name)}>
                  <span>{typeBadge(f.type)}</span>
                  <strong>{f.name}</strong>
                  <small>{f.type === "md" ? "Markdown" : f.type === "pdf" ? "PDF Document" : "Image"}</small>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ---- File Preview View ----

function FilePreviewView({ urlPath, type, name, onBack, imageIndex }: {
  urlPath: string; type: FileType; name: string; onBack: () => void;
  imageIndex: Map<string, string>;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(type === "md");

  const encoded = encodeUrlPath(urlPath);
  const ImgComponent = React.useMemo(() => makeImgComponent(urlPath, imageIndex), [urlPath, imageIndex]);

  useEffect(() => {
    if (type !== "md") return;
    setLoading(true);
    setContent(null);
    fetch(encoded)
      .then((r) => r.text())
      .then((t) => { setContent(preprocessMarkdown(t)); setLoading(false); })
      .catch(() => { setContent("Failed to load file."); setLoading(false); });
  }, [encoded, type]);

  return (
    <>
      <button className="back-btn" onClick={onBack}><ArrowLeft size={16} />Back</button>
      <div className="preview-header">
        <div>
          <h2>{name}</h2>
          <span>{urlPath}</span>
        </div>
        {/* md 不能在浏览器直接渲染，提供下载；pdf/image 直接新标签打开 */}
        {type === "md" ? (
          <a href={encoded} download={name + ".md"}>
            <Download size={15} />Download
          </a>
        ) : (
          <a href={encoded} target="_blank" rel="noreferrer">
            <ExternalLink size={15} />Open
          </a>
        )}
      </div>
      <div className="preview-body">
        {type === "md" && (
          loading
            ? <div className="empty-state">Loading…</div>
            : <div className="markdown-body">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeRaw, rehypeKatex]}
                  components={{ img: ImgComponent }}
                >
                  {content ?? ""}
                </ReactMarkdown>
              </div>
        )}
        {type === "pdf" && <iframe src={encoded} className="pdf-frame" title={name} />}
        {type === "image" && (
          <div className="image-preview">
            <img src={encoded} alt={name} />
          </div>
        )}
      </div>
    </>
  );
}

// ---- PDF List View ----

function PdfListView({ manifest, onFile }: {
  manifest: Manifest | null;
  onFile: (urlPath: string, type: FileType, name: string) => void;
}) {
  const [search, setSearch] = useState("");
  const pdfs = (manifest?.courses ?? []).flatMap((c) =>
    c.files.filter((f) => f.type === "pdf").map((f) => ({ ...f, courseName: c.name }))
  ).filter((f) => !search || f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <TopBar title="PDF Files" sub={`${manifest ? pdfs.length : "—"} documents`} search={search} onSearch={setSearch} />
      <div className="chapter-grid" style={{ marginTop: 16 }}>
        {pdfs.length === 0 && <div className="empty-state">No PDF files found.</div>}
        {pdfs.map((f) => (
          <button key={f.urlPath} className="file-row" onClick={() => onFile(f.urlPath, "pdf", f.name)}>
            <span>PDF</span>
            <strong>{f.name}</strong>
            <small>{f.courseName}</small>
          </button>
        ))}
      </div>
    </>
  );
}

// ---- Image List View ----

// ---- App ----

function App() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [page, setPage] = useState<Page>({ id: "home" });
  const [prevCourseId, setPrevCourseId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/notes-manifest.json")
      .then((r) => r.json())
      .then(setManifest)
      .catch(() => {});
  }, []);

  // fullName.toLowerCase() → urlPath for all image files across all courses
  const imageIndex = React.useMemo(() => {
    const idx = new Map<string, string>();
    for (const course of manifest?.courses ?? []) {
      for (const file of course.files) {
        if (file.type === "image") idx.set(file.fullName.toLowerCase(), file.urlPath);
      }
    }
    return idx;
  }, [manifest]);

  const activeNav: NavId =
    page.id === "courses" || page.id === "course" || page.id === "file" ? "courses"
      : page.id === "pdfs" ? "pdfs"
        : "home";

  function navTo(id: NavId) {
    setPage(
      id === "pdfs" ? { id: "pdfs" }
        : id === "courses" ? { id: "courses" }
          : { id: "home" }
    );
  }

  function openCourse(courseId: string) {
    setPage({ id: "course", courseId });
  }

  function openFile(urlPath: string, type: FileType, name: string) {
    if (page.id === "course") setPrevCourseId(page.courseId);
    setPage({ id: "file", urlPath, type, name });
  }

  function goBack() {
    if (page.id === "file") {
      if (prevCourseId) { setPage({ id: "course", courseId: prevCourseId }); setPrevCourseId(null); }
      else setPage({ id: "courses" });
    } else if (page.id === "course") {
      setPage({ id: "courses" });
    }
  }

  const activeCourseId =
    page.id === "course" ? page.courseId
      : page.id === "file" ? (prevCourseId ?? undefined)
        : undefined;

  return (
    <main className="app-shell">
      <Sidebar
        active={activeNav}
        onNav={navTo}
        manifest={manifest}
        onCourse={openCourse}
        activeCourseId={activeCourseId}
      />
      <section className="content">
        {page.id === "home" && <HomeView manifest={manifest} onNav={navTo} onCourse={openCourse} />}
        {page.id === "courses" && <CoursesView manifest={manifest} onCourse={openCourse} />}
        {page.id === "course" && manifest && (
          <CourseDetailView
            course={manifest.courses.find((c) => c.id === page.courseId)!}
            onBack={goBack}
            onFile={openFile}
          />
        )}
        {page.id === "file" && (
          <FilePreviewView urlPath={page.urlPath} type={page.type} name={page.name} onBack={goBack} imageIndex={imageIndex} />
        )}
        {page.id === "pdfs" && <PdfListView manifest={manifest} onFile={openFile} />}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
