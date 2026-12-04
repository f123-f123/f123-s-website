import { ArrowUpRight } from "lucide-react";
import type { StudyCategory, UnifiedCourse } from "../types";
import { STUDY_CATEGORIES } from "../config/taxonomy";
import { formatDate } from "../utils/format";

interface CourseCardProps {
  course: UnifiedCourse;
  onOpen: (category?: StudyCategory) => void;
}

export function CourseCard({ course, onOpen }: CourseCardProps) {
  const docCount = course.mdCount + course.pdfCount;
  const activeCategories = STUDY_CATEGORIES.filter((cat) => course.categoryCounts[cat.id] > 0);

  return (
    <article className="course-card" onClick={() => onOpen()}>
      <div className="course-card-top">
        <span className="course-code-badge">{course.code}</span>
        <span className="course-card-arrow" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </div>

      <h3 className="course-card-title">
        <button
          type="button"
          className="course-card-title-btn"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
        >
          {course.name}
        </button>
      </h3>
      <p className="course-card-desc">{course.description}</p>

      {activeCategories.length > 0 && (
        <div className="course-module-chips">
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`module-chip module-${cat.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpen(cat.id);
              }}
              title={`直接查看「${course.name}」的${cat.label}`}
            >
              <span>{cat.shortLabel}</span>
              <strong>{course.categoryCounts[cat.id]}</strong>
            </button>
          ))}
        </div>
      )}

      <div className="course-card-footer">
        <span>
          {docCount} 篇文档
          {course.imageCount > 0 ? ` · ${course.imageCount} 张图` : ""}
        </span>
        {course.latestUpdatedAt && <time>{formatDate(course.latestUpdatedAt)}</time>}
      </div>
    </article>
  );
}
