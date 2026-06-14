import { Form, Link } from "react-router";
import type { Route } from "./+types/comments._index";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import { requireSameOrigin } from "../../lib/csrf.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "评论审核 | MyBlog Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const filter = url.searchParams.get("filter") ?? "all";

  const where = filter === "pending" ? { approved: false } : {};

  const [comments, pendingCount] = await Promise.all([
    db.comment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        author: {
          select: { id: true, displayName: true, username: true, role: true },
        },
        post: { select: { id: true, slug: true, title: true } },
      },
    }),
    db.comment.count({ where: { approved: false } }),
  ]);

  return { comments, pendingCount, filter };
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const id = formData.get("id") as string;

  if (intent === "approve" && id) {
    await db.comment.update({
      where: { id },
      data: { approved: true },
    });
    return { ok: true };
  }

  if (intent === "unapprove" && id) {
    await db.comment.update({
      where: { id },
      data: { approved: false },
    });
    return { ok: true };
  }

  if (intent === "delete" && id) {
    await db.comment.delete({ where: { id } });
    return { ok: true };
  }

  return { ok: false };
}

export default function AdminComments({ loaderData }: Route.ComponentProps) {
  const { comments, pendingCount, filter } = loaderData;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">评论审核</h1>
        <span className="text-sm text-gray-500">
          待审核 <span className="font-bold text-amber-600">{pendingCount}</span>
        </span>
      </div>

      <div className="mb-4 flex gap-2 text-sm">
        {[
          { v: "all", label: "全部" },
          { v: "pending", label: "待审核" },
        ].map((f) => {
          const active = filter === f.v;
          const search = f.v === "all" ? "" : `?filter=${f.v}`;
          return (
            <Link
              key={f.v}
              to={`/admin/comments${search}`}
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
      </div>

      {comments.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            暂无评论
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li
              key={c.id}
              className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium">{c.author.displayName}</span>
                  <span className="text-xs text-gray-500">
                    @{c.author.username}
                  </span>
                  {c.author.role === "ADMIN" && (
                    <span className="rounded bg-accent-100 px-1.5 py-0.5 text-xs text-accent-700 dark:bg-accent-950 dark:text-accent-300">
                      管理员
                    </span>
                  )}
                  <span className="text-xs text-gray-400">
                    评论于{" "}
                    <Link
                      to={`/posts/${c.post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {c.post.title}
                    </Link>
                  </span>
                  <span className="text-xs text-gray-400">
                    · {new Date(c.createdAt).toLocaleString("zh-CN")}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {!c.approved ? (
                    <Form method="post" className="inline">
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="intent" value="approve" />
                      <button
                        type="submit"
                        className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-700 hover:bg-green-200 dark:bg-green-950 dark:text-green-400"
                      >
                        通过
                      </button>
                    </Form>
                  ) : (
                    <Form method="post" className="inline">
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="intent" value="unapprove" />
                      <button
                        type="submit"
                        className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400"
                      >
                        隐藏
                      </button>
                    </Form>
                  )}
                  <Form
                    method="post"
                    className="inline"
                    onSubmit={(e) => {
                      if (!confirm("确认删除？")) e.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="intent" value="delete" />
                    <button
                      type="submit"
                      className="rounded px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    >
                      删除
                    </button>
                  </Form>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                {c.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}