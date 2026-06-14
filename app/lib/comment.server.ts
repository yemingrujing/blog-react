/**
 * 评论 Markdown 渲染（server 端）
 * - marked 编译为 HTML
 * - DOMPurify 过滤 XSS（保留安全的格式标签）
 * - 不存 DB，每次重新计算（评论可能修改）
 */
import DOMPurify from "isomorphic-dompurify";
import { marked } from "marked";

marked.setOptions({
  gfm: true,
  breaks: true,
});

const ALLOWED_TAGS = [
  "p", "br", "strong", "em", "u", "s", "del", "ins",
  "code", "pre", "blockquote",
  "ul", "ol", "li",
  "a", "img",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "table", "thead", "tbody", "tr", "th", "td",
  "hr", "br",
];

const ALLOWED_ATTR = ["href", "title", "src", "alt", "target", "rel"];

export function renderCommentMarkdown(md: string): string {
  const rawHtml = marked.parse(md, { async: false }) as string;
  // 强制为外部链接添加 rel="noopener noreferrer" + target="_blank"
  const withSafeLinks = rawHtml.replace(
    /<a\s+([^>]*?)>/g,
    (match, attrs) => {
      if (attrs.includes("href=") && !attrs.includes("target=")) {
        return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
      }
      return match;
    }
  );
  return DOMPurify.sanitize(withSafeLinks, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    FORBID_TAGS: ["style", "script", "iframe", "form"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "style"],
  });
}