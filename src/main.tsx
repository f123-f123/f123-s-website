import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import {
  Code2, Library, FileText, FileImage, Search,
  GraduationCap, Layers3, Sparkles, ArrowLeft,
  ExternalLink, Home,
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

type NavId = "home" | "courses" | "pdfs" | "images";

type Page =
  | { id: "home" }
  | { id: "courses" }
  | { id: "course"; courseId: string }
  | { id: "file"; urlPath: string; type: FileType; name: string }
  | { id: "pdfs" }
  | { id: "images" };

// ---- Helpers ----

function encodeUrlPath(p: string) {
  return p.split("/").map(encodeURIComponent).join("/");
}

function typeBadge(type: FileType) {
  if (type === "pdf") return "PDF";
  if (type === "image") return "IMG";
  return "MD";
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

// ---- Sidebar ----

function Sidebar({ active, onNav }: { active: NavId; onNav: (id: NavId) => void }) {
  const items: [NavId, typeof Home, string][] = [
    ["home", Home, "Home"],
    ["courses", Library, "Courses"],
    ["pdfs", FileText, "PDFs"],
    ["images", FileImage, "Images"],
  ];
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Code2 size={22} /></div>
        <div><p>CS Notes</p><span>course knowledge base</span></div>
      </div>
      <nav className="nav-list">
        {items.map(([id, Icon, label]) => (
          <a key={id} className={active === id ? "active" : ""} onClick={() => onNav(id)} style={{ cursor: "pointer" }}>
            <Icon size={18} />{label}
          </a>
        ))}
      </nav>
      <section className="sidebar-panel">
        <p className="eyebrow">Source</p>
        <h2>Obsidian + Nutstore</h2>
        <p>Synced & organized by course.</p>
      </section>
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
        <article className="stat-card" onClick={() => onNav("images")} style={{ cursor: "pointer" }}>
          <div><FileImage size={20} /></div><p>Images</p><strong>{s?.image ?? "—"}</strong>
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

function CoursesView({ manifest, onCourse }: { manifest: Manifest | null; onCourse: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "md" | "pdf" | "image">("all");

  const courses = (manifest?.courses ?? []).filter((c) => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === "md" && c.mdCount === 0) return false;
    if (filter === "pdf" && c.pdfCount === 0) return false;
    if (filter === "image" && c.imageCount === 0) return false;
    return true;
  });

  return (
    <>
      <TopBar title="Courses" sub="All Courses" search={search} onSearch={setSearch} />
      <div className="section-heading">
        <div><h2 style={{ margin: 0 }}>{courses.length} courses</h2></div>
        <div className="tag-row">
          {(["all", "md", "pdf", "image"] as const).map((f) => (
            <button key={f} className={filter === f ? "selected" : ""} onClick={() => setFilter(f)}>
              {f === "all" ? "All" : f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div className="course-grid" style={{ marginTop: 16 }}>
        {courses.map((c) => <CourseCard key={c.id} course={c} onClick={() => onCourse(c.id)} />)}
        {courses.length === 0 && <div className="empty-state" style={{ gridColumn: "1/-1" }}>No courses found.</div>}
      </div>
    </>
  );
}

// ---- Course Detail View ----

function CourseDetailView({ course, onBack, onFile }: {
  course: Course; onBack: () => void;
  onFile: (urlPath: string, type: FileType, name: string) => void;
}) {
  const groups = groupByTopFolder(course.files);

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

function FilePreviewView({ urlPath, type, name, onBack }: {
  urlPath: string; type: FileType; name: string; onBack: () => void;
}) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(type === "md");

  const encoded = encodeUrlPath(urlPath);

  useEffect(() => {
    if (type !== "md") return;
    setLoading(true);
    setContent(null);
    fetch(encoded)
      .then((r) => r.text())
      .then((t) => { setContent(t); setLoading(false); })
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
        <a href={encoded} target="_blank" rel="noreferrer">
          <ExternalLink size={15} />Open
        </a>
      </div>
      <div className="preview-body">
        {type === "md" && (
          loading
            ? <div className="empty-state">Loading…</div>
            : <div className="markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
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

function ImageListView({ manifest, onFile }: {
  manifest: Manifest | null;
  onFile: (urlPath: string, type: FileType, name: string) => void;
}) {
  const [search, setSearch] = useState("");
  const images = (manifest?.courses ?? []).flatMap((c) =>
    c.files.filter((f) => f.type === "image").map((f) => ({ ...f, courseName: c.name }))
  ).filter((f) => !search || f.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <TopBar title="Images" sub={`${manifest ? images.length : "—"} images`} search={search} onSearch={setSearch} />
      <div
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginTop: 16 }}
      >
        {images.length === 0 && <div className="empty-state" style={{ gridColumn: "1/-1" }}>No images found.</div>}
        {images.map((f) => (
          <div
            key={f.urlPath}
            onClick={() => onFile(f.urlPath, "image", f.name)}
            style={{
              cursor: "pointer", background: "#fff", border: "1px solid #dbe7e3",
              borderRadius: 8, overflow: "hidden", padding: 8,
            }}
          >
            <img
              src={encodeUrlPath(f.urlPath)}
              alt={f.name}
              style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 6, display: "block" }}
            />
            <p style={{ margin: "8px 0 0", fontSize: 12, color: "#526963", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {f.name}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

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

  const activeNav: NavId =
    page.id === "courses" || page.id === "course" || page.id === "file" ? "courses"
      : page.id === "pdfs" ? "pdfs"
        : page.id === "images" ? "images"
          : "home";

  function navTo(id: NavId) {
    setPage(
      id === "pdfs" ? { id: "pdfs" }
        : id === "images" ? { id: "images" }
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

  return (
    <main className="app-shell">
      <Sidebar active={activeNav} onNav={navTo} />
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
          <FilePreviewView urlPath={page.urlPath} type={page.type} name={page.name} onBack={goBack} />
        )}
        {page.id === "pdfs" && <PdfListView manifest={manifest} onFile={openFile} />}
        {page.id === "images" && <ImageListView manifest={manifest} onFile={openFile} />}
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
