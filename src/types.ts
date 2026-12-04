export type FileType = "md" | "pdf" | "image";

export interface NoteFile {
  name: string;
  fullName: string;
  urlPath: string;
  type: FileType;
  folder: string;
  size?: number;
  updatedAt?: string;
}

export interface Course {
  id: string;
  name: string;
  source: string;
  mdCount: number;
  pdfCount: number;
  imageCount: number;
  latestUpdatedAt?: string;
  files: NoteFile[];
}

export interface Manifest {
  generated: string;
  stats: {
    courses: number;
    files: number;
    md: number;
    pdf: number;
    image: number;
  };
  courses: Course[];
}

export interface FlatFile extends NoteFile {
  courseId: string;
  courseName: string;
  source: string;
}

export type NavId = "home" | "courses" | "pdfs" | "gallery";

export type Route =
  | { id: "home" }
  | { id: "courses"; source?: string; filter?: "all" | "md" | "pdf" | "image" }
  | { id: "course"; courseId: string }
  | { id: "file"; urlPath: string; from?: string }
  | { id: "pdfs" }
  | { id: "gallery" };

export interface RecentItem {
  urlPath: string;
  name: string;
  type: FileType;
  courseId: string;
  courseName: string;
  visitedAt: number;
}

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export type Theme = "light" | "dark";
