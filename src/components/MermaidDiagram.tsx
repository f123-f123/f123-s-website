import { useEffect, useMemo, useState } from "react";
import { render } from "pele";
import { Check, Code2, Copy, Eye, Maximize2, X } from "lucide-react";

interface MermaidDiagramProps {
  code: string;
}

export default function MermaidDiagram({ code }: MermaidDiagramProps) {
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const cleanCode = useMemo(() => code.replace(/\u00A0/g, " ").trim(), [code]);

  const { svg, error } = useMemo(() => {
    try {
      const result = render(cleanCode);
      return { svg: result.svg, error: null as string | null };
    } catch (err) {
      return {
        svg: "",
        error: err instanceof Error ? err.message : "Mermaid 图表渲染失败",
      };
    }
  }, [cleanCode]);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [zoomed]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  return (
    <>
      <div className="mermaid-card">
        <div className="mermaid-bar">
          <span className="mermaid-label">Mermaid · Pele</span>
          <div className="mermaid-actions">
            {svg && !showSource && (
              <button
                type="button"
                className="mermaid-btn"
                onClick={() => setZoomed(true)}
                title="全屏放大查看"
              >
                <Maximize2 size={13} />
                <span>放大</span>
              </button>
            )}
            <button
              type="button"
              className="mermaid-btn"
              onClick={() => setShowSource((v) => !v)}
            >
              {showSource ? <Eye size={13} /> : <Code2 size={13} />}
              <span>{showSource ? "图表" : "源码"}</span>
            </button>
            <button type="button" className="mermaid-btn" onClick={handleCopy}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? "已复制" : "复制"}</span>
            </button>
          </div>
        </div>

        {showSource || error ? (
          <div className="mermaid-source-wrap">
            {error && <div className="mermaid-error">渲染异常：{error}</div>}
            <pre className="mermaid-source">
              <code>{cleanCode}</code>
            </pre>
          </div>
        ) : (
          <div
            className="mermaid-stage pele"
            onClick={() => setZoomed(true)}
            title="点击放大查看图表"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>

      {zoomed && svg && (
        <div
          className="lightbox-backdrop"
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mermaid 图表放大预览"
        >
          <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <span className="lightbox-caption">Mermaid 图表预览 (Pele)</span>
            <button
              type="button"
              className="icon-btn-dark"
              onClick={() => setZoomed(false)}
              aria-label="关闭预览"
            >
              <X size={18} />
            </button>
          </div>
          <div className="lightbox-stage" onClick={() => setZoomed(false)}>
            <div
              className="mermaid-zoom-canvas pele"
              onClick={(e) => e.stopPropagation()}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        </div>
      )}
    </>
  );
}
