import { useState } from "react";
import { Form, Link, useSearchParams } from "react-router";
import type { Route } from "./+types/posts.$id.edit";
import { Editor } from "../../components/Editor";
import { useAutoSave } from "../../hooks/useAutoSave";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import {
  compileMarkdown,
  generateExcerpt,
} from "../../lib/markdown.server";

export function headers() {
  return CACHE.private;
}

export function meta({ data }: Route.MetaArgs) {
  return [
    {
      title: data?.post
        ? `编辑：${data.post.title} | MyBlog Admin`
        : "编辑文章",
    },
  ];
}

export async function loader({ params }: Route.LoaderArgs) {
  const [post, categories, tags] = await Promise.all([
    db.post.findUnique({
      where: { id: params.id },
      include: { tags: { select: { id: true } } },
    }),
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!post) {
    throw new Response("文章不存在", { status: 404 });
  }

  return {
    post: {
      ...post,
      publishedAt: post.publishedAt?.toISOString() ?? null,
      createdAt: post.createdAt.toISOString(),
      updatedAt: post.updatedAt.toISOString(),
    },
    categories,
    tags,
    selectedTagIds: post.tags.map((t) => t.id),
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("_intent") as string;

  const existing = await db.post.findUnique({ where: { id: params.id } });
  if (!existing) {
    return { ok: false, error: "文章不存在" };
  }

  if (intent === "autosave") {
    const content = (formData.get("content") as string) ?? existing.content;
    const title = (formData.get("title") as string) ?? existing.title;
    const excerpt = (formData.get("excerpt") as string) || existing.excerpt;

    await db.post.update({
      where: { id: params.id },
      data: {
        title,
        content,
        contentHtml: compileMarkdown(content),
        excerpt: excerpt ?? generateExcerpt(content),
      },
    });
    return { ok: true, intent: "autosave" };
  }

  if (intent === "save") {
    const title = (formData.get("title") as string)?.trim();
    const content = (formData.get("content") as string) ?? "";
    const excerpt = (formData.get("excerpt") as string)?.trim() || null;
    const categoryId = (formData.get("categoryId") as string) || null;
    const tagIds = (formData.getAll("tagIds") as string[]).filter(Boolean);
    const status = (formData.get("status") as string) === "PUBLISHED"
      ? "PUBLISHED"
      : "DRAFT";

    await db.post.update({
      where: { id: params.id },
      data: {
        title: title ?? existing.title,
        content,
        contentHtml: compileMarkdown(content),
        excerpt: excerpt ?? generateExcerpt(content),
        status,
        categoryId: categoryId || null,
        tags: { set: tagIds.map((id) => ({ id })) },
        publishedAt:
          status === "PUBLISHED" && !existing.publishedAt
            ? new Date()
            : existing.publishedAt,
      },
    });
    return { ok: true, intent: "save" };
  }

  if (intent === "delete") {
    await db.post.delete({ where: { id: params.id } });
    return { ok: true, intent: "delete" };
  }

  return { ok: false };
}

export default function EditPost({ loaderData }: Route.ComponentProps) {
  const { post, categories, tags, selectedTagIds } = loaderData;
  const [params] = useSearchParams();
  const justCreated = params.get("created") === "1";

  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [excerpt, setExcerpt] = useState(post.excerpt ?? "");

  // 自动保存（仅 DRAFT 文章）
  const saveStatus = useAutoSave({
    url: `/admin/posts/${post.id}/edit`,
    data: { title, content, excerpt },
  });

  return (
    <div>
      {justCreated && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          ✓ 文章已创建。下面所有改动会自动保存为草稿。
        </div>
      )}

      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">
          <span className="text-gray-400">编辑：</span>
          {title || "未命名"}
        </h1>
        <div className="flex items-center gap-3">
          <SaveStatusBadge status={saveStatus} />
          {post.status === "PUBLISHED" && (
            <Link
              to={`/posts/${post.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-accent-600 hover:underline"
            >
              查看 →
            </Link>
          )}
          <Link
            to="/admin/posts"
            className="text-sm text-gray-500 hover:underline"
          >
            ← 返回
          </Link>
        </div>
      </div>

      <Form method="post" className="space-y-6">
        <input type="hidden" name="_intent" value="save" />

        <div>
          <label className="mb-1 block text-sm font-medium">标题 *</label>
          <input
            name="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">摘要</label>
          <textarea
            name="excerpt"
            rows={2}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">正文 *</label>
          <Editor
            name="content"
            value={content}
            onChange={setContent}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">分类</label>
            <select
              name="categoryId"
              defaultValue={post.categoryId ?? ""}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">— 无分类 —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">标签</label>
            <div className="flex flex-wrap gap-2 rounded-md border border-gray-300 p-2 dark:border-gray-700 dark:bg-gray-900">
              {tags.map((t) => (
                <label
                  key={t.id}
                  className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-xs dark:bg-gray-800"
                >
                  <input
                    type="checkbox"
                    name="tagIds"
                    value={t.id}
                    defaultChecked={selectedTagIds.includes(t.id)}
                  />
                  {t.name}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">发布状态</label>
          <div className="flex gap-3 text-sm">
            <label className="inline-flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="DRAFT"
                defaultChecked={post.status === "DRAFT"}
              />
              草稿
            </label>
            <label className="inline-flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="PUBLISHED"
                defaultChecked={post.status === "PUBLISHED"}
              />
              发布
            </label>
            <label className="inline-flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="ARCHIVED"
                defaultChecked={post.status === "ARCHIVED"}
              />
              归档
            </label>
          </div>
        </div>

        <div className="flex justify-between border-t border-gray-200 pt-6 dark:border-gray-800">
          <button
            type="button"
            onClick={(e) => {
              const form = (e.currentTarget as HTMLButtonElement).form;
              if (!form) return;
              if (
                !confirm(`确认删除「${title}」？此操作不可撤销！`)
              )
                return;
              const intentInput = form.querySelector(
                'input[name="_intent"]'
              ) as HTMLInputElement;
              intentInput.value = "delete";
              form.submit();
            }}
            className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            删除
          </button>
          <div className="flex gap-3">
            <Link
              to="/admin/posts"
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
            >
              取消
            </Link>
            <button
              type="submit"
              className="rounded-lg bg-accent-600 px-6 py-2 font-medium text-white hover:bg-accent-700"
            >
              保存
            </button>
          </div>
        </div>
      </Form>
    </div>
  );
}

/**
 * ManualEditor 已废弃 — 用统一的 components/Editor.tsx（受控/非受控自动适配）
 */

function SaveStatusBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; label: string }> = {
    idle: {
      color: "text-gray-400",
      label: "未改动",
    },
    saving: {
      color: "text-amber-500",
      label: "保存中…",
    },
    saved: {
      color: "text-green-500",
      label: "✓ 已自动保存",
    },
    error: {
      color: "text-red-500",
      label: "保存失败",
    },
  };
  const s = map[status] ?? map.idle;
  return <span className={`text-xs ${s.color}`}>{s.label}</span>;
}