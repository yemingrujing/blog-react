import { Form, Link } from "react-router";
import type { Route } from "./+types/posts._index";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "文章管理 | MyBlog Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? "all";

  const where =
    status === "all" ? {} : { status: status.toUpperCase() as any };

  const posts = await db.post.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: {
      category: { select: { name: true } },
      author: { select: { displayName: true } },
      _count: { select: { comments: true } },
    },
  });

  return { posts, status };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  const id = formData.get("id") as string;

  if (intent === "delete" && id) {
    await db.post.delete({ where: { id } });
    return { ok: true };
  }

  if (intent === "togglePublish" && id) {
    const post = await db.post.findUnique({ where: { id } });
    if (!post) return { ok: false };
    const nextStatus = post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await db.post.update({
      where: { id },
      data: {
        status: nextStatus,
        publishedAt: nextStatus === "PUBLISHED" ? new Date() : post.publishedAt,
      },
    });
    return { ok: true };
  }

  return { ok: false };
}

export default function AdminPostsList({ loaderData }: Route.ComponentProps) {
  const { posts, status } = loaderData;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">文章管理</h1>
        <Link
          to="/admin/posts/new"
          className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white hover:bg-accent-700"
        >
          + 新建文章
        </Link>
      </div>

      {/* 状态筛选 */}
      <div className="mb-4 flex gap-2 text-sm">
        {[
          { v: "all", label: "全部" },
          { v: "published", label: "已发布" },
          { v: "draft", label: "草稿" },
          { v: "archived", label: "已归档" },
        ].map((f) => {
          const active =
            (f.v === "all" && status === "all") ||
            status.toLowerCase() === f.v;
          const search = f.v === "all" ? "" : `?status=${f.v}`;
          return (
            <Link
              key={f.v}
              to={`/admin/posts${search}`}
              className={`rounded-md px-3 py-1 ${
                active
                  ? "bg-accent-100 text-accent-700 dark:bg-accent-950 dark:text-accent-300"
                  : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
        <span className="ml-auto text-xs text-gray-500">
          共 {posts.length} 篇
        </span>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            暂无文章
          </p>
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-gray-500">
            <tr className="border-b border-gray-200 dark:border-gray-800">
              <th className="py-2">标题</th>
              <th className="py-2">分类</th>
              <th className="py-2">状态</th>
              <th className="py-2">评论</th>
              <th className="py-2">阅读</th>
              <th className="py-2">更新于</th>
              <th className="py-2 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr
                key={p.id}
                className="border-b border-gray-100 dark:border-gray-800"
              >
                <td className="py-3 font-medium">
                  <Link
                    to={`/admin/posts/${p.id}/edit`}
                    className="hover:text-accent-600 dark:hover:text-accent-400"
                  >
                    {p.title}
                  </Link>
                </td>
                <td className="py-3 text-gray-500">{p.category?.name ?? "—"}</td>
                <td className="py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-3 text-gray-500">{p._count.comments}</td>
                <td className="py-3 text-gray-500">{p.viewCount}</td>
                <td className="py-3 text-xs text-gray-500">
                  {new Date(p.updatedAt).toLocaleDateString("zh-CN")}
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex gap-2 text-xs">
                    {p.status === "PUBLISHED" && (
                      <Link
                        to={`/posts/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-500 hover:underline"
                      >
                        查看
                      </Link>
                    )}
                    <Form method="post" className="inline">
                      <input type="hidden" name="id" value={p.id} />
                      <input
                        type="hidden"
                        name="intent"
                        value="togglePublish"
                      />
                      <button
                        type="submit"
                        className="text-gray-500 hover:underline"
                      >
                        {p.status === "PUBLISHED" ? "转草稿" : "发布"}
                      </button>
                    </Form>
                    <Form
                      method="post"
                      className="inline"
                      onSubmit={(e) => {
                        if (!confirm(`确认删除「${p.title}」？`)) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="intent" value="delete" />
                      <button
                        type="submit"
                        className="text-red-600 hover:underline"
                      >
                        删除
                      </button>
                    </Form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PUBLISHED: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
    DRAFT: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
    ARCHIVED: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  };
  const label: Record<string, string> = {
    PUBLISHED: "已发布",
    DRAFT: "草稿",
    ARCHIVED: "已归档",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs ${map[status] ?? ""}`}>
      {label[status] ?? status}
    </span>
  );
}