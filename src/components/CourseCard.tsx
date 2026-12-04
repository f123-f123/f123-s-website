import { ArrowUpRight, FileText, Image as ImageIcon, NotebookText } from "lucide-react";
import type { Course } from "../types";
import { formatDate, sourceShortLabel } from "../utils/format";

interface CourseCardProps {
  course: Course;
  onClick: () => void;
}

export function CourseCard({ course, onClick }: CourseCardProps) {
  const total = Math.max(course.files.length, 1);
  const mdPct = (course.mdCount / total) * 100;
  const pdfPct = (course.pdfCount / total) * 100;
  const imgPct = (course.imageCount / total) * 100;

  return (
    <button type="button" className="course-card" onClick={onClick}>
      <div className="course-card-top">
        <span className="source-pill">{sourceShortLabel(course.source)}</span>
        <span className="course-card-arrow" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </div>

      <h3 className="course-card-title">{course.name}</h3>

      <div className="course-card-meta">
        {course.mdCount > 0 && (
          <span>
            <NotebookText size={13} />
            {course.mdCount} 笔记
          </span>
        )}
        {course.pdfCount > 0 && (
          <span>
            <FileText size={13} />
            {course.pdfCount} PDF
          </span>
        )}
        {course.imageCount > 0 && (
          <span>
            <ImageIcon size={13} />
            {course.imageCount} 图片
          </span>
        )}
      </div>

      <div className="course-card-bar" aria-hidden="true">
        {mdPct > 0 && <span className="bar-md" style={{ width: `${mdPct}%` }} />}
        {pdfPct > 0 && <span className="bar-pdf" style={{ width: `${pdfPct}%` }} />}
        {imgPct > 0 && <span className="bar-img" style={{ width: `${imgPct}%` }} />}
      </div>

      <div className="course-card-footer">
        <span>共 {course.files.length} 个文件</span>
        {course.latestUpdatedAt && <time>{formatDate(course.latestUpdatedAt)}</time>}
      </div>
    </button>
  );
}
