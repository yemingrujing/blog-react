import { describe, expect, it } from "vitest";
import { generateExcerpt, generateSlug } from "./markdown.server";

describe("generateSlug", () => {
  it("converts English title to lowercase kebab", () => {
    expect(generateSlug("Hello World")).toBe("hello-world");
  });

  it("converts Chinese title to pinyin", () => {
    const slug = generateSlug("你好世界");
    expect(slug).toBe("nihaoshijie");
  });

  it("handles mixed content", () => {
    const slug = generateSlug("Hello 世界");
    expect(slug).toMatch(/^hello.*shijie$/);
  });

  it("falls back to timestamp when empty", () => {
    const slug = generateSlug("");
    expect(slug).toMatch(/^post-\d+$/);
  });

  it("strips trailing/leading hyphens", () => {
    expect(generateSlug("!!!hello!!!")).toBe("hello");
  });

  it("limits to 60 chars", () => {
    const long = "a".repeat(100);
    const slug = generateSlug(long);
    expect(slug.length).toBeLessThanOrEqual(60);
  });
});

describe("generateExcerpt", () => {
  it("removes code blocks", () => {
    const md = "前面文字\n```js\nconst x = 1;\n```\n后面文字";
    const excerpt = generateExcerpt(md);
    expect(excerpt).not.toContain("const x");
    expect(excerpt).toContain("前面文字");
  });

  it("removes inline code", () => {
    const md = "看 `foo()` 函数";
    expect(generateExcerpt(md)).not.toContain("`");
  });

  it("strips markdown markers", () => {
    const md = "# 标题\n**加粗** 和 *斜体*";
    const excerpt = generateExcerpt(md);
    expect(excerpt).not.toContain("#");
    expect(excerpt).not.toContain("**");
  });

  it("truncates to max + ellipsis", () => {
    const md = "x".repeat(200);
    const excerpt = generateExcerpt(md, 50);
    expect(excerpt.length).toBe(51); // 50 + "…"
    expect(excerpt.endsWith("…")).toBe(true);
  });

  it("returns full content if shorter than max", () => {
    const md = "短文本";
    expect(generateExcerpt(md)).toBe("短文本");
  });

  it("converts images and links properly", () => {
    const md = "![alt](pic.png) 和 [link](url)";
    const excerpt = generateExcerpt(md);
    expect(excerpt).not.toContain("!");
    expect(excerpt).not.toContain("(");
    // 图片被剥离（包括 alt），链接保留 link 文本
    expect(excerpt).not.toContain("alt");
    expect(excerpt).toContain("link");
    expect(excerpt).toContain("和");
  });
});