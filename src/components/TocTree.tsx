import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, ListTree } from "lucide-react";
import type { TocHeading } from "../types";

export interface TocNode extends TocHeading {
  children: TocNode[];
  descendantCount: number;
}

interface TocTreeProps {
  headings: TocHeading[];
  activeId: string;
  onJump: (id: string) => void;
}

function buildTocTree(headings: TocHeading[]): {
  roots: TocNode[];
  parentMap: Map<string, string | null>;
  branchIds: string[];
} {
  const roots: TocNode[] = [];
  const stack: TocNode[] = [];
  const parentMap = new Map<string, string | null>();
  const branchIds: string[] = [];

  for (const h of headings) {
    const node: TocNode = { ...h, children: [], descendantCount: 0 };
    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop();
    }
    if (stack.length === 0) {
      roots.push(node);
      parentMap.set(node.id, null);
    } else {
      const parent = stack[stack.length - 1];
      parent.children.push(node);
      parentMap.set(node.id, parent.id);
    }
    stack.push(node);
  }

  function countDescendants(node: TocNode): number {
    let total = 0;
    for (const ch of node.children) {
      total += 1 + countDescendants(ch);
    }
    node.descendantCount = total;
    if (node.children.length > 0) branchIds.push(node.id);
    return total;
  }

  for (const r of roots) countDescendants(r);
  return { roots, parentMap, branchIds };
}

function getAncestors(id: string, parentMap: Map<string, string | null>): string[] {
  const out: string[] = [];
  let cur = parentMap.get(id) ?? null;
  while (cur) {
    out.push(cur);
    cur = parentMap.get(cur) ?? null;
  }
  return out;
}

export function TocTree({ headings, activeId, onJump }: TocTreeProps) {
  const { roots, parentMap, branchIds } = useMemo(() => buildTocTree(headings), [headings]);
  const isDense = headings.length > 22;

  const [expanded, setExpanded] = useState<Set<string>>(() => {
    if (!isDense) return new Set(branchIds);
    // For dense documents (e.g. 258-heading exam papers), start collapsed at top level
    return new Set();
  });

  const listRef = useRef<HTMLElement>(null);

  // Reset expansion state when switching to a different document
  useEffect(() => {
    if (!isDense) {
      setExpanded(new Set(branchIds));
    } else {
      setExpanded(new Set());
    }
  }, [headings, isDense, branchIds]);

  // Auto-expand the ancestor chain of the currently active heading while scrolling
  useEffect(() => {
    if (!activeId) return;
    const ancestors = getAncestors(activeId, parentMap);
    if (ancestors.length > 0) {
      setExpanded((prev) => {
        const missing = ancestors.some((a) => !prev.has(a));
        if (!missing) return prev;
        const next = new Set(prev);
        for (const a of ancestors) next.add(a);
        return next;
      });
    }
  }, [activeId, parentMap]);

  // Keep active TOC button gently scrolled into view inside the TOC panel
  useEffect(() => {
    if (!activeId || !listRef.current) return;
    const activeBtn = listRef.current.querySelector<HTMLElement>(`[data-toc-id="${CSS.escape(activeId)}"]`);
    if (activeBtn) {
      const container = listRef.current;
      const top = activeBtn.offsetTop;
      const bottom = top + activeBtn.offsetHeight;
      if (top < container.scrollTop + 24 || bottom > container.scrollTop + container.clientHeight - 24) {
        container.scrollTo({
          top: Math.max(0, top - container.clientHeight * 0.35),
          behavior: "smooth",
        });
      }
    }
  }, [activeId]);

  const allExpanded = branchIds.length > 0 && branchIds.every((id) => expanded.has(id));

  function toggleNode(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allExpanded) {
      setExpanded(new Set());
    } else {
      setExpanded(new Set(branchIds));
    }
  }

  function renderNodes(nodes: TocNode[], depth: number) {
    return (
      <ul className={`toc-branch depth-${depth}`}>
        {nodes.map((node) => {
          const hasChildren = node.children.length > 0;
          const isOpen = expanded.has(node.id);
          const isActive = activeId === node.id;
          const hasActiveDescendant =
            !isActive && activeId ? getAncestors(activeId, parentMap).includes(node.id) : false;

          return (
            <li key={node.id} className="toc-node">
              <div
                className={`toc-row ${isActive ? "is-active" : ""} ${hasActiveDescendant ? "has-active" : ""}`}
                data-toc-id={node.id}
              >
                {hasChildren ? (
                  <button
                    type="button"
                    className="toc-caret"
                    onClick={() => toggleNode(node.id)}
                    aria-label={isOpen ? "折叠子目录" : "展开子目录"}
                    aria-expanded={isOpen}
                  >
                    {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>
                ) : (
                  <span className="toc-dot" aria-hidden="true" />
                )}

                <button
                  type="button"
                  className="toc-link"
                  onClick={() => {
                    if (hasChildren && !isOpen) toggleNode(node.id);
                    onJump(node.id);
                  }}
                  title={node.text}
                >
                  <span className="toc-link-text">{node.text}</span>
                  {hasChildren && !isOpen && (
                    <span className="toc-child-count">{node.descendantCount}</span>
                  )}
                </button>
              </div>

              {hasChildren && isOpen && renderNodes(node.children, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <aside className="reader-toc" aria-label="目录大纲">
      <div className="toc-header">
        <div className="toc-header-left">
          <ListTree size={14} />
          <span>目录大纲</span>
          <small>{headings.length}</small>
        </div>
        {branchIds.length > 0 && (
          <button
            type="button"
            className="toc-toggle-all"
            onClick={toggleAll}
            title={allExpanded ? "全部折叠" : "全部展开"}
            aria-label={allExpanded ? "全部折叠" : "全部展开"}
          >
            {allExpanded ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
          </button>
        )}
      </div>

      <nav ref={listRef} className="toc-scroll">
        {renderNodes(roots, 0)}
      </nav>
    </aside>
  );
}
