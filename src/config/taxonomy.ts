import type {
  DomainGroup,
  DomainId,
  Manifest,
  NoteFile,
  OrganizedCatalog,
  OrganizedFile,
  StudyCategory,
  UnifiedCourse,
} from "../types";

export interface DomainMeta {
  id: DomainId;
  indexLabel: string;
  name: string;
  subtitle: string;
}

export const DOMAIN_META: DomainMeta[] = [
  {
    id: "cs-core",
    indexLabel: "01",
    name: "计算机专业课",
    subtitle: "数据结构、数字逻辑、人工智能与高性能计算核心课程",
  },
  {
    id: "math-physics",
    indexLabel: "02",
    name: "数理基础课",
    subtitle: "离散数学、微积分与大学物理基础理论与真题整理",
  },
  {
    id: "practice",
    indexLabel: "03",
    name: "算法与专题实践",
    subtitle: "LeetCode 算法题解与编程专题训练",
  },
  {
    id: "other",
    indexLabel: "04",
    name: "其他归档",
    subtitle: "新增同步但尚未归类的课程目录",
  },
];

export interface CategoryMeta {
  id: StudyCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const STUDY_CATEGORIES: CategoryMeta[] = [
  {
    id: "notes",
    label: "知识点与课程笔记",
    shortLabel: "知识点",
    description: "概念梳理、章节笔记、课本整理与学习总结",
  },
  {
    id: "labs",
    label: "实验报告与课程项目",
    shortLabel: "实验项目",
    description: "Lab 实验记录、Project 报告、Verilog 代码与课程大作业",
  },
  {
    id: "exams",
    label: "考试题库与真题解析",
    shortLabel: "真题题库",
    description: "期中/期末历年试卷、模拟题、小测、作业与算法题解",
  },
  {
    id: "references",
    label: "教材与参考文档",
    shortLabel: "教材参考",
    description: "电子教材、课程参考书与补充 PDF",
  },
];

interface CourseRule {
  id: string;
  code: string;
  name: string;
  description: string;
  domainId: DomainId;
  matchFolders: string[];
}

const COURSE_RULES: CourseRule[] = [
  {
    id: "fds",
    code: "FDS",
    name: "数据结构基础",
    description: "树、堆、并查集与图论算法，含期中/期末历年题库、朋辈辅学及 Project 1–3",
    domainId: "cs-core",
    matchFolders: ["fds"],
  },
  {
    id: "digital-logic",
    code: "DLD",
    name: "数字逻辑设计",
    description: "数逻知识总结、Verilog 代码与 Lab 实验，含 FPGA《坦克大战》课程大作业与仿真波形",
    domainId: "cs-core",
    matchFolders: ["数字逻辑", "数字逻辑设计", "大作业", "verilog实验教程"],
  },
  {
    id: "ai",
    code: "AI",
    name: "人工智能基础",
    description: "人工智能基础 A 知识点整理、多智能体协作实验报告、Lab6 参考与复习题目",
    domainId: "cs-core",
    matchFolders: ["人机a", "ai"],
  },
  {
    id: "hpc",
    code: "HPC",
    name: "高性能计算",
    description: "Linux 集群搭建、NFS 共享与 Slurm 调度配置，OpenMPI / BLAS / HPL 实验报告",
    domainId: "cs-core",
    matchFolders: ["hpc"],
  },
  {
    id: "discrete-math",
    code: "DM",
    name: "离散数学及其应用",
    description: "Rosen 教材、集合运算与对角化等核心专题，以及 2024–2025 期中与历年真题解析",
    domainId: "math-physics",
    matchFolders: ["离散数学及其应用"],
  },
  {
    id: "calculus",
    code: "CALC",
    name: "微积分",
    description: "无穷级数笔记、小测模拟与历年卷答案整理",
    domainId: "math-physics",
    matchFolders: ["微积分"],
  },
  {
    id: "physics",
    code: "PHYS",
    name: "大学物理",
    description: "气体动理论、期中课本重点梳理、模拟题与综合试题汇编",
    domainId: "math-physics",
    matchFolders: ["大学物理"],
  },
  {
    id: "leetcode",
    code: "LC",
    name: "LeetCode 题解",
    description: "二叉树层序/中序遍历、前中序建树与不同 BST 等专题刷题记录",
    domainId: "practice",
    matchFolders: ["leetcode"],
  },
];

// File-level overrides for notes that were accidentally stored in another folder
const FILE_COURSE_OVERRIDES: Array<{ pattern: RegExp; courseId: string }> = [
  { pattern: /(^|\/)fds\d{2}-\d{2}\.md$/i, courseId: "fds" },
];

function matchRuleByFolder(folderName: string): CourseRule | undefined {
  const key = folderName.trim().toLowerCase();
  return COURSE_RULES.find((r) => r.matchFolders.includes(key));
}

function resolveTargetCourse(rawCourseName: string, file: NoteFile): CourseRule | null {
  for (const override of FILE_COURSE_OVERRIDES) {
    if (override.pattern.test(file.urlPath)) {
      const hit = COURSE_RULES.find((r) => r.id === override.courseId);
      if (hit) return hit;
    }
  }
  return matchRuleByFolder(rawCourseName) ?? null;
}

export function classifyFile(file: NoteFile, courseId: string, rawCourseName: string): StudyCategory {
  const combined = `${rawCourseName}/${file.folder}/${file.name}`.toLowerCase();

  if (courseId === "leetcode") {
    return "exams";
  }

  // Textbook / reference PDFs
  if (file.type === "pdf" && /(edition|rosen|textbook|教材|参考书)/i.test(combined)) {
    return "references";
  }

  // Labs, projects, FPGA big assignment, Verilog code
  if (/(lab\d*|project\d*|report|大作业|实验|verilog|数逻代码|lru-k|lru|multi-agent|多智能体)/i.test(combined)) {
    return "labs";
  }

  // Exams, quizzes, past papers, exercises, problem sets
  if (/(期中|期末|历年|试卷|题库|模拟|小测|作业|试题|题目|答案|解析|midterm|final|fds24-25|离散202\d)/i.test(combined)) {
    return "exams";
  }

  if (file.type === "pdf") {
    return "references";
  }

  return "notes";
}

export function buildOrganizedCatalog(manifest: Manifest | null): OrganizedCatalog {
  if (!manifest) {
    return {
      generated: "",
      domains: [],
      courses: [],
      files: [],
      stats: { courses: 0, files: 0, md: 0, pdf: 0, image: 0, exams: 0, labs: 0 },
    };
  }

  const courseMap = new Map<string, UnifiedCourse>();
  const dynamicRuleOrder: string[] = [];

  function ensureCourse(rule: CourseRule): UnifiedCourse {
    let existing = courseMap.get(rule.id);
    if (!existing) {
      existing = {
        id: rule.id,
        code: rule.code,
        name: rule.name,
        description: rule.description,
        domainId: rule.domainId,
        sources: [],
        rawFolders: [],
        mdCount: 0,
        pdfCount: 0,
        imageCount: 0,
        categoryCounts: { notes: 0, labs: 0, exams: 0, references: 0 },
        latestUpdatedAt: "",
        files: [],
      };
      courseMap.set(rule.id, existing);
    }
    return existing;
  }

  for (const rawCourse of manifest.courses) {
    for (const f of rawCourse.files) {
      const matched = resolveTargetCourse(rawCourse.name, f);
      let rule: CourseRule;
      if (matched) {
        rule = matched;
      } else {
        const dynamicId = `other-${rawCourse.name.toLowerCase()}`;
        if (!dynamicRuleOrder.includes(dynamicId)) dynamicRuleOrder.push(dynamicId);
        rule = {
          id: dynamicId,
          code: rawCourse.name.slice(0, 4).toUpperCase(),
          name: rawCourse.name,
          description: `来自 ${rawCourse.source} 目录的课程笔记资料`,
          domainId: "other",
          matchFolders: [rawCourse.name.toLowerCase()],
        };
      }

      const target = ensureCourse(rule);
      if (!target.sources.includes(rawCourse.source)) target.sources.push(rawCourse.source);
      const rawFolderLabel = `${rawCourse.source}/${rawCourse.name}`;
      if (!target.rawFolders.includes(rawFolderLabel)) target.rawFolders.push(rawFolderLabel);

      const category = classifyFile(f, target.id, rawCourse.name);
      const orgFile: OrganizedFile = {
        ...f,
        courseId: target.id,
        courseName: target.name,
        courseCode: target.code,
        domainId: target.domainId,
        source: rawCourse.source,
        rawFolder: f.folder ? `${rawCourse.name}/${f.folder}` : rawCourse.name,
        category,
      };

      target.files.push(orgFile);
      if (f.type === "md") target.mdCount += 1;
      else if (f.type === "pdf") target.pdfCount += 1;
      else if (f.type === "image") target.imageCount += 1;

      if (f.type !== "image") {
        target.categoryCounts[category] += 1;
      }

      if (f.updatedAt && f.updatedAt > target.latestUpdatedAt) {
        target.latestUpdatedAt = f.updatedAt;
      }
    }
  }

  // Order courses deterministically: configured rules first, then dynamic ones
  const orderedIds = [
    ...COURSE_RULES.map((r) => r.id).filter((id) => courseMap.has(id)),
    ...dynamicRuleOrder.filter((id) => courseMap.has(id)),
  ];

  const courses = orderedIds.map((id) => {
    const c = courseMap.get(id)!;
    // Sort files inside each course: non-images by name, preserving clean grouping
    c.files.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    return c;
  });

  const domains: DomainGroup[] = DOMAIN_META.map((meta) => ({
    ...meta,
    courses: courses.filter((c) => c.domainId === meta.id),
  })).filter((d) => d.courses.length > 0);

  const allFiles = courses.flatMap((c) => c.files);

  return {
    generated: manifest.generated,
    domains,
    courses,
    files: allFiles,
    stats: {
      courses: courses.length,
      files: allFiles.length,
      md: allFiles.filter((f) => f.type === "md").length,
      pdf: allFiles.filter((f) => f.type === "pdf").length,
      image: allFiles.filter((f) => f.type === "image").length,
      exams: allFiles.filter((f) => f.type !== "image" && f.category === "exams").length,
      labs: allFiles.filter((f) => f.type !== "image" && f.category === "labs").length,
    },
  };
}
