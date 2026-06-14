import { Form, Link, useActionData, useSearchParams } from "react-router";
import type { Route } from "./+types/users._index";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import { requireSameOrigin } from "../../lib/csrf.server";
import { getCurrentUser } from "../../lib/auth.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "用户管理 | MyBlog Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const me = await getCurrentUser(request);
  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      disabled: true,
      disabledAt: true,
      disabledReason: true,
      createdAt: true,
      _count: { select: { posts: true, comments: true } },
    },
  });

  return { me, users };
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const me = await getCurrentUser(request);
  if (!me || me.role !== "ADMIN") {
    throw new Response("Forbidden", { status: 403 });
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const id = formData.get("id") as string;

  if (intent === "toggleDisabled" && id) {
    if (id === me.id) {
      return { ok: false, error: "不能禁用自己" };
    }
    const user = await db.user.findUnique({ where: { id } });
    if (!user) return { ok: false, error: "用户不存在" };
    const newDisabled = !user.disabled;
    await db.user.update({
      where: { id },
      data: {
        disabled: newDisabled,
        disabledAt: newDisabled ? new Date() : null,
      },
    });
    return { ok: true, intent: "toggleDisabled" };
  }

  if (intent === "delete" && id) {
    if (id === me.id) {
      return { ok: false, error: "不能删除自己" };
    }
    await db.user.delete({ where: { id } });
    return { ok: true, intent: "delete" };
  }

  return { ok: false, error: "未知操作" };
}

export default function AdminUsers({ loaderData }: Route.ComponentProps) {
  const { me, users } = loaderData;
  const actionData = useActionData<typeof action>();
  const [params] = useSearchParams();
  const justCreated = params.get("created");

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">用户管理</h1>
        <Link
          to="/admin/users/new"
          className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white hover:bg-accent-700"
        >
          + 新建用户
        </Link>
      </div>

      {actionData?.ok === false && actionData.error && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          ✗ {actionData.error}
        </div>
      )}
      {justCreated && (
        <div className="mb-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          ✓ 用户 @{justCreated} 已创建
        </div>
      )}

      <table className="w-full text-sm">
        <thead className="text-left text-xs uppercase text-gray-500">
          <tr className="border-b border-gray-200 dark:border-gray-800">
            <th className="py-2">用户</th>
            <th className="py-2">邮箱</th>
            <th className="py-2">角色</th>
            <th className="py-2">状态</th>
            <th className="py-2">文章</th>
            <th className="py-2">评论</th>
            <th className="py-2">注册于</th>
            <th className="py-2 text-right">操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr
              key={u.id}
              className={`border-b border-gray-100 dark:border-gray-800 ${
                u.disabled ? "opacity-60" : ""
              }`}
            >
              <td className="py-3">
                <div className="font-medium">
                  <Link
                    to={`/admin/users/${u.id}/edit`}
                    className="hover:text-accent-600 dark:hover:text-accent-400"
                  >
                    {u.displayName}
                  </Link>
                </div>
                <div className="text-xs text-gray-500">@{u.username}</div>
                {u.id === me?.id && (
                  <span className="ml-2 rounded bg-accent-100 px-1.5 py-0.5 text-xs text-accent-700 dark:bg-accent-950 dark:text-accent-300">
                    你
                  </span>
                )}
              </td>
              <td className="py-3 text-gray-600 dark:text-gray-400">
                {u.email}
              </td>
              <td className="py-3">
                <RoleBadge role={u.role} />
              </td>
              <td className="py-3">
                {u.disabled ? (
                  <span
                    className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700 dark:bg-red-950 dark:text-red-400"
                    title={u.disabledReason ?? ""}
                  >
                    🔒 禁用
                  </span>
                ) : (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700 dark:bg-green-950 dark:text-green-400">
                    ✓ 启用
                  </span>
                )}
              </td>
              <td className="py-3 text-gray-500">{u._count.posts}</td>
              <td className="py-3 text-gray-500">{u._count.comments}</td>
              <td className="py-3 text-xs text-gray-500">
                {new Date(u.createdAt).toLocaleDateString("zh-CN")}
              </td>
              <td className="py-3 text-right">
                <div className="inline-flex items-center gap-2 text-xs">
                  <Link
                    to={`/admin/users/${u.id}/edit`}
                    className="text-accent-600 hover:underline"
                  >
                    编辑
                  </Link>
                  {u.id !== me?.id && (
                    <>
                      <Form method="post" className="inline">
                        <input type="hidden" name="id" value={u.id} />
                        <input
                          type="hidden"
                          name="intent"
                          value="toggleDisabled"
                        />
                        <button
                          type="submit"
                          className={
                            u.disabled
                              ? "text-green-600 hover:underline"
                              : "text-amber-600 hover:underline"
                          }
                        >
                          {u.disabled ? "启用" : "禁用"}
                        </button>
                      </Form>
                      <Form
                        method="post"
                        className="inline"
                        onSubmit={(e) => {
                          if (
                            !confirm(
                              `确认删除「${u.displayName}」？所有文章/评论保留但变为匿名！`
                            )
                          )
                            e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="intent" value="delete" />
                        <button
                          type="submit"
                          className="text-red-600 hover:underline"
                        >
                          删除
                        </button>
                      </Form>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, string> = {
    ADMIN: "bg-accent-100 text-accent-700 dark:bg-accent-950 dark:text-accent-300",
    AUTHOR: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
    USER: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  };
  const label: Record<string, string> = {
    ADMIN: "管理员",
    AUTHOR: "作者",
    USER: "读者",
  };
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs ${map[role] ?? ""}`}
    >
      {label[role] ?? role}
    </span>
  );
}