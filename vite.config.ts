import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";

// ---- manifest generator ----

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".bmp"]);
const SKIP_DIRS = new Set(["模板", "Excalidraw", ".obsidian", ".trash", ".git"]);
const SKIP_NAMES = new Set(["临时渲染文件.md"]);

type FileType = "md" | "pdf" | "image";

interface FileEntry {
  name: string;
  fullName: string;
  urlPath: string;
  type: FileType;
  folder: string;
  size: number;
  updatedAt: string;
}

interface CourseEntry {
  id: string;
  name: string;
  source: string;
  mdCount: number;
  pdfCount: number;
  imageCount: number;
  latestUpdatedAt: string;
  files: FileEntry[];
}

function getFileType(filename: string): FileType | null {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".md") return "md";
  if (ext === ".pdf") return "pdf";
  if (IMAGE_EXTS.has(ext)) return "image";
  return null;
}

function walkCourse(absDir: string, urlBase: string, relBase: string): FileEntry[] {
  const files: FileEntry[] = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(absDir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name) || SKIP_NAMES.has(entry.name)) continue;
    const fullAbs = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      const subRel = relBase ? `${relBase}/${entry.name}` : entry.name;
      files.push(...walkCourse(fullAbs, `${urlBase}/${entry.name}`, subRel));
    } else {
      const fileType = getFileType(entry.name);
      if (!fileType) continue;
      const ext = path.extname(entry.name);
      let size = 0;
      let updatedAt = "";
      try {
        const stat = fs.statSync(fullAbs);
        size = stat.size;
        updatedAt = stat.mtime.toISOString();
      } catch {
        // ignore stat errors
      }
      files.push({
        name: path.basename(entry.name, ext),
        fullName: entry.name,
        urlPath: `${urlBase}/${entry.name}`,
        type: fileType,
        folder: relBase,
        size,
        updatedAt,
      });
    }
  }
  return files;
}

function generateNotesManifest(publicDir: string) {
  const notesDir = path.join(publicDir, "synced-notes");
  if (!fs.existsSync(notesDir)) {
    console.warn("[notes-manifest] public/synced-notes not found, skipping");
    return;
  }

  const courses: CourseEntry[] = [];

  let sources: string[];
  try {
    sources = fs.readdirSync(notesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !SKIP_DIRS.has(e.name))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b, "zh-CN"));
  } catch {
    sources = [];
  }

  for (const source of sources) {
    const sourceDir = path.join(notesDir, source);

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(sourceDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isDirectory() || SKIP_DIRS.has(entry.name)) continue;

      const files = walkCourse(
        path.join(sourceDir, entry.name),
        `/synced-notes/${source}/${entry.name}`,
        ""
      );
      if (files.length === 0) continue;

      const latestUpdatedAt = files.reduce(
        (latest, f) => (f.updatedAt > latest ? f.updatedAt : latest),
        ""
      );

      courses.push({
        id: `${source}-${entry.name}`,
        name: entry.name,
        source,
        mdCount: files.filter((f) => f.type === "md").length,
        pdfCount: files.filter((f) => f.type === "pdf").length,
        imageCount: files.filter((f) => f.type === "image").length,
        latestUpdatedAt,
        files,
      });
    }
  }

  const manifest = {
    generated: new Date().toISOString(),
    stats: {
      courses: courses.length,
      files: courses.reduce((s, c) => s + c.files.length, 0),
      md: courses.reduce((s, c) => s + c.mdCount, 0),
      pdf: courses.reduce((s, c) => s + c.pdfCount, 0),
      image: courses.reduce((s, c) => s + c.imageCount, 0),
    },
    courses,
  };

  fs.writeFileSync(path.join(publicDir, "notes-manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(`[notes-manifest] ${courses.length} courses, ${manifest.stats.files} files`);
}

function notesManifestPlugin(): Plugin {
  let publicDir: string;
  let timer: ReturnType<typeof setTimeout> | null = null;

  return {
    name: "notes-manifest",

    configResolved(config) {
      publicDir = config.publicDir;
      generateNotesManifest(publicDir);
    },

    configureServer(server) {
      const notesDir = path.join(publicDir, "synced-notes");

      server.watcher.add(notesDir);
      let initialScanDone = false;
      server.watcher.on("ready", () => { initialScanDone = true; });

      function scheduleRegen(file: string) {
        if (!initialScanDone) return;
        if (!file.startsWith(notesDir)) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          generateNotesManifest(publicDir);
          server.ws.send({ type: "full-reload" });
          timer = null;
        }, 600);
      }

      server.watcher.on("add", scheduleRegen);
      server.watcher.on("unlink", scheduleRegen);
      server.watcher.on("addDir", scheduleRegen);
      server.watcher.on("unlinkDir", scheduleRegen);
    },
  };
}

// ---- vite config ----

export default defineConfig({
  plugins: [react(), notesManifestPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/pele")) return "pele";
          if (id.includes("node_modules/katex")) return "katex";
          if (
            id.includes("node_modules/react-markdown") ||
            id.includes("node_modules/remark-") ||
            id.includes("node_modules/rehype-") ||
            id.includes("node_modules/unified") ||
            id.includes("node_modules/micromark") ||
            id.includes("node_modules/mdast") ||
            id.includes("node_modules/hast")
          ) {
            return "markdown";
          }
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom")) {
            return "react-vendor";
          }
        },
      },
    },
  },
});
