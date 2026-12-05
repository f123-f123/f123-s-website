import { createHighlighterCore, type HighlighterCore, type LanguageRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

type LangLoader = () => Promise<{ default: LanguageRegistration[] }>;

const LANG_ALIASES: Record<string, string> = {
  c: "c",
  h: "c",
  "c++": "cpp",
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  hpp: "cpp",
  verilog: "verilog",
  v: "verilog",
  sv: "system-verilog",
  systemverilog: "system-verilog",
  "system-verilog": "system-verilog",
  py: "python",
  python: "python",
  sh: "bash",
  bash: "bash",
  shell: "bash",
  zsh: "bash",
  json: "json",
  jsonc: "json",
  yaml: "yaml",
  yml: "yaml",
  js: "javascript",
  javascript: "javascript",
  ts: "typescript",
  typescript: "typescript",
  tsx: "tsx",
  jsx: "jsx",
  sql: "sql",
  html: "html",
  xml: "html",
  css: "css",
  md: "markdown",
  markdown: "markdown",
  java: "java",
  rs: "rust",
  rust: "rust",
  go: "go",
  asm: "asm",
  assembly: "asm",
  makefile: "makefile",
  make: "makefile",
  cmake: "cmake",
};

const LANG_LOADERS: Record<string, LangLoader> = {
  c: () => import("@shikijs/langs/c"),
  cpp: () => import("@shikijs/langs/cpp"),
  verilog: () => import("@shikijs/langs/verilog"),
  "system-verilog": () => import("@shikijs/langs/system-verilog"),
  python: () => import("@shikijs/langs/python"),
  bash: () => import("@shikijs/langs/bash"),
  json: () => import("@shikijs/langs/json"),
  yaml: () => import("@shikijs/langs/yaml"),
  javascript: () => import("@shikijs/langs/javascript"),
  typescript: () => import("@shikijs/langs/typescript"),
  tsx: () => import("@shikijs/langs/tsx"),
  jsx: () => import("@shikijs/langs/jsx"),
  sql: () => import("@shikijs/langs/sql"),
  html: () => import("@shikijs/langs/html"),
  css: () => import("@shikijs/langs/css"),
  markdown: () => import("@shikijs/langs/markdown"),
  java: () => import("@shikijs/langs/java"),
  rust: () => import("@shikijs/langs/rust"),
  go: () => import("@shikijs/langs/go"),
  asm: () => import("@shikijs/langs/asm"),
  makefile: () => import("@shikijs/langs/makefile"),
  cmake: () => import("@shikijs/langs/cmake"),
};

let highlighterPromise: Promise<HighlighterCore> | null = null;
const loadedLangs = new Set<string>();

export function normalizeLang(raw: string): string | null {
  const key = raw.trim().toLowerCase();
  if (!key || key === "plain" || key === "plaintext" || key === "text" || key === "txt") {
    return null;
  }
  return LANG_ALIASES[key] ?? null;
}

async function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = Promise.all([
      import("@shikijs/themes/github-light"),
      import("@shikijs/themes/github-dark-default"),
    ]).then(([lightTheme, darkTheme]) =>
      createHighlighterCore({
        themes: [lightTheme.default, darkTheme.default],
        langs: [],
        engine: createJavaScriptRegexEngine({ forgiving: true }),
      })
    );
  }
  return highlighterPromise;
}

/**
 * Load only the Shiki grammars actually used in the current Markdown document.
 * Returns null if the document contains no supported highlighted languages.
 */
export async function ensureShikiLanguages(rawLangs: Iterable<string>): Promise<HighlighterCore | null> {
  const needed = new Set<string>();
  for (const raw of rawLangs) {
    const norm = normalizeLang(raw);
    if (norm && LANG_LOADERS[norm]) needed.add(norm);
  }
  if (needed.size === 0) return null;

  const highlighter = await getHighlighter();
  const toLoad = [...needed].filter((l) => !loadedLangs.has(l));

  if (toLoad.length > 0) {
    const modules = await Promise.all(
      toLoad.map(async (lang) => {
        try {
          const mod = await LANG_LOADERS[lang]();
          return { lang, grammar: mod.default };
        } catch {
          return null;
        }
      })
    );
    const valid = modules.filter((m): m is { lang: string; grammar: LanguageRegistration[] } => m !== null);
    if (valid.length > 0) {
      await highlighter.loadLanguage(...valid.map((v) => v.grammar));
      for (const v of valid) loadedLangs.add(v.lang);
    }
  }

  return highlighter;
}

export function highlightWithShiki(highlighter: HighlighterCore | null, code: string, rawLang: string): string | null {
  if (!highlighter) return null;
  const lang = normalizeLang(rawLang);
  if (!lang || !loadedLangs.has(lang)) return null;
  try {
    return highlighter.codeToHtml(code, {
      lang,
      themes: {
        light: "github-light",
        dark: "github-dark-default",
      },
      defaultColor: "light",
    });
  } catch {
    return null;
  }
}
