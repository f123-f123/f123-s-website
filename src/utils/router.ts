import type { Route } from "../types";

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, "") || "/";
  const [pathname, queryStr = ""] = raw.split("?");
  const params = new URLSearchParams(queryStr);
  const parts = pathname.split("/").filter(Boolean);

  if (parts.length === 0) return { id: "home" };

  if (parts[0] === "courses") {
    const source = params.get("source") ?? undefined;
    const f = params.get("type");
    const filter = f === "md" || f === "pdf" || f === "image" || f === "all" ? f : undefined;
    return { id: "courses", source, filter };
  }

  if (parts[0] === "course" && parts[1]) {
    return { id: "course", courseId: decodeURIComponent(parts.slice(1).join("/")) };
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
      if (route.source) p.set("source", route.source);
      if (route.filter && route.filter !== "all") p.set("type", route.filter);
      const q = p.toString();
      return q ? `#/courses?${q}` : "#/courses";
    }
    case "course":
      return `#/course/${encodeURIComponent(route.courseId)}`;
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
