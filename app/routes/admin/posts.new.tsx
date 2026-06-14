import { Form, Link, redirect, useActionData } from "react-router";
import type { Route } from "./+types/posts.new";
import { Editor } from "../../components/Editor";
import { requireAdmin } from "../../lib/admin.server";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import {
  compileMarkdown,
  generateExcerpt,
  generateSlug,
} from "../../lib/markdown.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "新建文章 | MyBlog Admin" }];
}

export async function loader(_: Route.LoaderArgs) {
  const [categories, tags] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.tag.findMany({ orderBy: { name: "asc" } }),
  ]);
  return { categories, tags };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const title = (formData.get("title") as string)?.trim();
  const content = (formData.get("content") as string) ?? "";
  const excerpt = (formData.get("excerpt") as string)?.trim() || null;
  const categoryId = (formData.get("categoryId") as string) || null;
  const tagIds = (formData.getAll("tagIds") as string[]).filter(Boolean);
  const status = (formData.get("status") as string) === "PUBLISHED"
    ? "PUBLISHED"
    : "DRAFT";
  const slugInput = (formData.get("slug") as string)?.trim();

  // 校验
  const errors: Record<string, string> = {};
  if (!title) errors.title = "标题不能为空";
  if (!content || content.length < 5) errors.content = "正文至少 5 个字";
  if (Object.keys(errors).length > 0) {
    return { errors, values: Object.fromEntries(formData) };
  }

  // 生成 slug（如果用户没填）
  const baseSlug = slugInput || generateSlug(title);
  let slug = baseSlug;
  let suffix = 1;
  while (await db.post.findUnique({ where: { slug } })) {
    suffix++;
    slug = `${baseSlug}-${suffix}`;
  }

  const author = await requireAdmin(request);

  const post = await db.post.create({
    data: {
      title: title!,
      slug,
      content,
      contentHtml: compileMarkdown(content),
      excerpt: excerpt ?? generateExcerpt(content),
      status,
      authorId: author.id,
      categoryId: categoryId || null,
      tags: { connect: tagIds.map((id) => ({ id })) },
      publishedAt: status === "PUBLISHED" ? new Date() : null,
    },
  });

  return redirect(`/admin/posts/${post.id}/edit?created=1`);
}

export default function NewPost({ loaderData }: Route.ComponentProps) {
  const { categories, tags } = loaderData;
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">新建文章</h1>
        <Link
          to="/admin/posts"
          className="text-sm text-gray-500 hover:underline"
        >
          ← 返回列表
        </Link>
      </div>

      <Form method="post" className="space-y-6">
        {/* 标题 */}
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium">标题 *</label>
          <input
            id="title"
            name="title"
            type="text"
            required
            placeholder="给你的文章起个标题"
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
          {errors.title && (
            <p className="mt-1 text-xs text-red-500">{errors.title}</p>
          )}
        </div>

        {/* Slug */}
        <div>
          <label htmlFor="slug" className="mb-1 block text-sm font-medium">
            URL Slug{" "}
            <span className="text-xs text-gray-400">
              （留空则自动从标题生成）
            </span>
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            pattern="[a-z0-9-]+"
            placeholder="my-first-post"
            className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-sm focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        {/* 摘要 */}
        <div>
          <label htmlFor="excerpt" className="mb-1 block text-sm font-medium">
            摘要{" "}
            <span className="text-xs text-gray-400">
              （留空自动从正文提取前 150 字）
            </span>
          </label>
          <textarea
            id="excerpt"
            name="excerpt"
            rows={2}
            placeholder="一句话介绍这篇文章"
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        {/* 正文 */}
        <div>
          <label htmlFor="content" className="mb-1 block text-sm font-medium">正文 *</label>
          <Editor name="content" rows={20} />
          {errors.content && (
            <p className="mt-1 text-xs text-red-500">{errors.content}</p>
          )}
        </div>

        {/* 分类 */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="categoryId" className="mb-1 block text-sm font-medium">分类</label>
            <select
              id="categoryId"
              name="categoryId"
              defaultValue=""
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
            <span className="mb-1 block text-sm font-medium">标签</span>
            <div className="flex flex-wrap gap-2 rounded-md border border-gray-300 p-2 dark:border-gray-700 dark:bg-gray-900">
              {tags.map((t) => (
                <label
                  key={t.id}
                  className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-xs dark:bg-gray-800"
                >
                  <input type="checkbox" name="tagIds" value={t.id} />
                  {t.name}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* 状态 */}
        <div>
          <label className="mb-1 block text-sm font-medium">发布状态</label>
          <div className="flex gap-3 text-sm">
            <label className="inline-flex items-center gap-1">
              <input
                type="radio"
                name="status"
                value="DRAFT"
                defaultChecked
              />
              保存为草稿
            </label>
            <label className="inline-flex items-center gap-1">
              <input type="radio" name="status" value="PUBLISHED" />
              立即发布
            </label>
          </div>
        </div>

        {/* 提交 */}
        <div className="flex gap-3">
          <button
            type="submit"
            className="rounded-lg bg-accent-600 px-6 py-2 font-medium text-white hover:bg-accent-700"
          >
            创建
          </button>
          <Link
            to="/admin/posts"
            className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            取消
          </Link>
        </div>
      </Form>
    </div>
  );
}