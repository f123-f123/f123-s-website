export type FileType = "md" | "pdf" | "image";

export type DomainId = "cs-core" | "math-physics" | "practice" | "other";

export type StudyCategory = "notes" | "labs" | "exams" | "references";

export interface NoteFile {
  name: string;
  fullName: string;
  urlPath: string;
  type: FileType;
  folder: string;
  size?: number;
  updatedAt?: string;
}

export interface RawCourse {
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
  courses: RawCourse[];
}

export interface OrganizedFile extends NoteFile {
  courseId: string;
  courseName: string;
  courseCode: string;
  domainId: DomainId;
  source: string;
  rawFolder: string;
  category: StudyCategory;
}

export interface UnifiedCourse {
  id: string;
  code: string;
  name: string;
  description: string;
  domainId: DomainId;
  sources: string[];
  rawFolders: string[];
  mdCount: number;
  pdfCount: number;
  imageCount: number;
  categoryCounts: Record<StudyCategory, number>;
  latestUpdatedAt: string;
  files: OrganizedFile[];
}

export interface DomainGroup {
  id: DomainId;
  indexLabel: string;
  name: string;
  subtitle: string;
  courses: UnifiedCourse[];
}

export interface OrganizedCatalog {
  generated: string;
  domains: DomainGroup[];
  courses: UnifiedCourse[];
  files: OrganizedFile[];
  stats: {
    courses: number;
    files: number;
    md: number;
    pdf: number;
    image: number;
    exams: number;
    labs: number;
  };
}

export type NavId = "home" | "courses" | "pdfs" | "gallery";

export type Route =
  | { id: "home" }
  | { id: "courses"; domain?: DomainId; category?: StudyCategory | "all" }
  | { id: "course"; courseId: string; category?: StudyCategory }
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
