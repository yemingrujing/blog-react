/**
 * Markdown 编译 + 代码高亮
 * 对应计划书 §5.2
 *
 * Shiki createHighlighter 同步初始化，单例缓存
 */
import { Marked } from "marked";
import { createHighlighter, type Highlighter } from "shiki";
import { pinyin } from "pinyin-pro";

let highlighter: Highlighter | null = null;

function getHighlighter(): Highlighter {
  if (!highlighter) {
    highlighter = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: [
        "javascript",
        "typescript",
        "jsx",
        "tsx",
        "bash",
        "shell",
        "json",
        "html",
        "css",
        "sql",
        "python",
        "markdown",
        "yaml",
        "text",
      ],
    }) as unknown as Highlighter;
  }
  return highlighter;
}

const marked = new Marked({
  gfm: true,
  breaks: false,
});

marked.use({
  renderer: {
    code({ text, lang }) {
      const language = lang && /^[a-z0-9]+$/i.test(lang) ? lang : "text";
      const hl = getHighlighter();
      try {
        return hl.codeToHtml(text, {
          lang: language,
          themes: { light: "github-light", dark: "github-dark" },
          defaultColor: false,
        });
      } catch {
        const escaped = text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return `<pre><code>${escaped}</code></pre>`;
      }
    },
  },
});

/**
 * 同步编译 Markdown → HTML（已含代码高亮）
 */
export function compileMarkdown(md: string): string {
  return marked.parse(md, { async: false }) as string;
}

/**
 * 从标题生成 slug
 * - 中文 → pinyin
 * - 非法字符替换为 -
 * - 全部小写
 */
export function generateSlug(title: string): string {
  const pinyinStr = pinyin(title, {
    toneType: "none",
    type: "array",
    nonZh: "consecutive",
  })
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return pinyinStr || `post-${Date.now()}`;
}

/**
 * 生成 excerpt（自动从正文提取）
 * 去掉 Markdown 标记，取前 N 字
 */
export function generateExcerpt(md: string, max = 150): string {
  const stripped = md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]+`/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_~\-]+/g, " ")
    .replace(/\n+/g, " ")
    .trim();

  return stripped.length > max ? stripped.slice(0, max) + "…" : stripped;
}