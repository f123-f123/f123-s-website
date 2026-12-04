import { useEffect } from "react";
import { ExternalLink, X } from "lucide-react";

interface LightboxProps {
  src: string;
  alt: string;
  onClose: () => void;
}

export function Lightbox({ src, alt, onClose }: LightboxProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={alt || "图片预览"}>
      <div className="lightbox-bar" onClick={(e) => e.stopPropagation()}>
        <span className="lightbox-caption">{alt || "图片预览"}</span>
        <div className="lightbox-actions">
          <a href={src} target="_blank" rel="noreferrer" className="icon-btn-dark" title="在新标签页打开原图">
            <ExternalLink size={16} />
            <span>原图</span>
          </a>
          <button type="button" className="icon-btn-dark" onClick={onClose} aria-label="关闭预览">
            <X size={18} />
          </button>
        </div>
      </div>
      <div className="lightbox-stage" onClick={onClose}>
        <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
      </div>
    </div>
  );
}
