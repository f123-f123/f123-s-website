import { createRoot } from "react-dom/client";
import { Code2, Library, Layers3, Search, GraduationCap, FileText, FileImage, Sparkles } from "lucide-react";
import "./styles.css";

function App() {
  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Code2 size={22} /></div><div><p>CS Notes</p><span>course knowledge base</span></div></div>
        <nav className="nav-list">
          <a className="active" href="#"><Library size={18} />Courses</a>
          <a href="#"><FileText size={18} />PDF</a>
          <a href="#"><FileImage size={18} />Images</a>
        </nav>
        <section className="sidebar-panel">
          <p className="eyebrow">Source</p><h2>Obsidian + Nutstore</h2>
          <p>Synced & organized by course.</p>
        </section>
      </aside>
      <section className="content">
        <header className="topbar">
          <div><p className="eyebrow">Computer Science Notebook</p><h1>Course Notes</h1></div>
          <label className="search-box"><Search size={18} /><input placeholder="Search courses" readOnly /></label>
        </header>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Knowledge Base</p>
            <h2>Turn scattered materials into a clear, reviewable CS learning map.</h2>
            <p>Notes from Obsidian and Nutstore are auto-categorized by course.</p>
          </div>
          <div className="hero-board">
            <div className="board-row strong"><Layers3 size={18} />D:\Obsidian</div>
            <div className="board-row">C:\Users\HP\Nutstore\1\...</div>
          </div>
        </section>
        <section className="stats-grid">
          <article className="stat-card"><div><GraduationCap size={20} /></div><p>Courses</p><strong>14</strong></article>
          <article className="stat-card"><div><FileText size={20} /></div><p>Chapters</p><strong>28</strong></article>
          <article className="stat-card"><div><FileImage size={20} /></div><p>Images</p><strong>60</strong></article>
          <article className="stat-card"><div><Sparkles size={20} /></div><p>Files</p><strong>139</strong></article>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
