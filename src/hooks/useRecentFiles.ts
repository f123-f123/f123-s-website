import { useCallback, useState } from "react";
import type { FileType, RecentItem } from "../types";

const STORAGE_KEY = "cs-notes-recent";
const MAX_ITEMS = 8;

function loadRecent(): RecentItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function useRecentFiles() {
  const [recent, setRecent] = useState<RecentItem[]>(loadRecent);

  const recordVisit = useCallback(
    (item: { urlPath: string; name: string; type: FileType; courseId: string; courseName: string }) => {
      setRecent((prev) => {
        const filtered = prev.filter((r) => r.urlPath !== item.urlPath);
        const next: RecentItem[] = [{ ...item, visitedAt: Date.now() }, ...filtered].slice(0, MAX_ITEMS);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const clearRecent = useCallback(() => {
    setRecent([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return { recent, recordVisit, clearRecent };
}
