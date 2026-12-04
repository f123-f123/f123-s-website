import type { DomainId, Route, StudyCategory } from "../types";

const VALID_DOMAINS = new Set<DomainId>(["cs-core", "math-physics", "practice", "other"]);
const VALID_CATEGORIES = new Set<StudyCategory>(["notes", "labs", "exams", "references"]);

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, "") || "/";
  const [pathname, queryStr = ""] = raw.split("?");
  const params = new URLSearchParams(queryStr);
  const parts = pathname.split("/").filter(Boolean);

  if (parts.length === 0) return { id: "home" };

  if (parts[0] === "courses") {
    const d = params.get("domain") as DomainId | null;
    const c = params.get("category") as StudyCategory | "all" | null;
    return {
      id: "courses",
      domain: d && VALID_DOMAINS.has(d) ? d : undefined,
      category: c === "all" || (c && VALID_CATEGORIES.has(c)) ? c : undefined,
    };
  }

  if (parts[0] === "course" && parts[1]) {
    const c = params.get("category") as StudyCategory | null;
    return {
      id: "course",
      courseId: decodeURIComponent(parts.slice(1).join("/")),
      category: c && VALID_CATEGORIES.has(c) ? c : undefined,
    };
  }

  if (parts[0] === "file") {
    const urlPath = params.get("path");
    const from = params.get("from") ?? undefined;
    if (urlPath) return { id: "file", urlPath, from };
    return { id: "courses" };
  }

  if (parts[0] === "pdfs") return { id: "pdfs" };
  if (parts[0] === "gallery") return { id: "gallery" };

  return { id: "home" };
}

export function buildHash(route: Route): string {
  switch (route.id) {
    case "home":
      return "#/";
    case "courses": {
      const p = new URLSearchParams();
      if (route.domain) p.set("domain", route.domain);
      if (route.category && route.category !== "all") p.set("category", route.category);
      const q = p.toString();
      return q ? `#/courses?${q}` : "#/courses";
    }
    case "course": {
      const base = `#/course/${encodeURIComponent(route.courseId)}`;
      return route.category ? `${base}?category=${route.category}` : base;
    }
    case "file": {
      const p = new URLSearchParams();
      p.set("path", route.urlPath);
      if (route.from) p.set("from", route.from);
      return `#/file?${p.toString()}`;
    }
    case "pdfs":
      return "#/pdfs";
    case "gallery":
      return "#/gallery";
  }
}
