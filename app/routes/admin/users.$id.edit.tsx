import { Form, Link, useActionData, redirect } from "react-router";
import type { Route } from "./+types/users.$id.edit";
import { Section } from "../../components/Section";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import { requireAdmin } from "../../lib/admin.server";
import { requireSameOrigin } from "../../lib/csrf.server";
import { hashPassword } from "../../lib/password.server";
import { ProfileSchema } from "../../lib/validation";

export function headers() {
  return CACHE.private;
}

export function meta({ data }: Route.MetaArgs) {
  return [
    {
      title: data?.user
        ? `编辑：${data.user.displayName} | MyBlog Admin`
        : "编辑用户",
    },
  ];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const user = await db.user.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      bio: true,
      role: true,
      disabled: true,
      disabledAt: true,
      disabledReason: true,
      createdAt: true,
    },
  });
  if (!user) {
    throw new Response("用户不存在", { status: 404 });
  }
  return { user: { ...user, createdAt: user.createdAt.toISOString() } };
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const me = await requireAdmin(request);

  const formData = await request.formData();
  const intent = formData.get("_intent") as string;

  if (intent === "updateProfile") {
    const parsed = ProfileSchema.safeParse({
      displayName: formData.get("displayName"),
      bio: formData.get("bio"),
    });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errors[issue.path[0] as string] = issue.message;
      }
      return { ok: false, errors };
    }
    await db.user.update({
      where: { id: params.id },
      data: parsed.data,
    });
    return { ok: true, intent: "updateProfile" };
  }

  if (intent === "changeRole") {
    const newRole = formData.get("role") as string;
    if (!["USER", "AUTHOR", "ADMIN"].includes(newRole)) {
      return { ok: false, error: "非法角色" };
    }
    if (params.id === me.id && newRole !== "ADMIN") {
      return { ok: false, error: "不能降级自己" };
    }
    await db.user.update({
      where: { id: params.id },
      data: { role: newRole as "USER" | "AUTHOR" | "ADMIN" },
    });
    return { ok: true, intent: "changeRole" };
  }

  if (intent === "setDisabled") {
    const disabled = formData.get("disabled") === "true";
    const reason = (formData.get("disabledReason") as string) || null;
    if (params.id === me.id && disabled) {
      return { ok: false, error: "不能禁用自己" };
    }
    await db.user.update({
      where: { id: params.id },
      data: {
        disabled,
        disabledAt: disabled ? new Date() : null,
        disabledReason: reason,
      },
    });
    return { ok: true, intent: "setDisabled" };
  }

  if (intent === "resetPassword") {
    const newPassword = formData.get("newPassword") as string;
    if (newPassword.length < 8) {
      return { ok: false, error: "密码至少 8 个字符" };
    }
    await db.user.update({
      where: { id: params.id },
      data: { passwordHash: await hashPassword(newPassword) },
    });
    return { ok: true, intent: "resetPassword" };
  }

  if (intent === "delete") {
    if (params.id === me.id) {
      return { ok: false, error: "不能删除自己" };
    }
    await db.user.delete({ where: { id: params.id } });
    return redirect("/admin/users");
  }

  return { ok: false, error: "未知操作" };
}

export default function EditUser({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const actionData = useActionData<typeof action>();
  void actionData;

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">
          编辑用户：
          <span className="text-gray-500">{user.displayName}</span>
        </h1>
        <Link
          to="/admin/users"
          className="text-sm text-gray-500 hover:underline"
        >
          ← 返回
        </Link>
      </div>

      {actionData?.ok && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          ✓ 已保存
        </div>
      )}
      {actionData?.ok === false && actionData.error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          ✗ {actionData.error}
        </div>
      )}

      <div className="mb-3 text-xs text-gray-500">
        注册于 {new Date(user.createdAt).toLocaleString("zh-CN")} · @
        {user.username} · {user.email}
      </div>

      {/* 1. 基础资料 */}
      <Section title="基础资料">
        <Form method="post" className="space-y-3">
          <input type="hidden" name="_intent" value="updateProfile" />
          <div>
            <label className="mb-1 block text-sm font-medium">昵称</label>
            <input
              name="displayName"
              defaultValue={user.displayName}
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">个人简介</label>
            <textarea
              name="bio"
              defaultValue={user.bio ?? ""}
              rows={2}
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-accent-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-700"
          >
            保存资料
          </button>
        </Form>
      </Section>

      {/* 2. 角色 */}
      <Section title="角色">
        <Form method="post" className="flex items-center gap-2">
          <input type="hidden" name="_intent" value="changeRole" />
          <select
            name="role"
            defaultValue={user.role}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="USER">读者</option>
            <option value="AUTHOR">作者</option>
            <option value="ADMIN">管理员</option>
          </select>
          <button
            type="submit"
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            更新角色
          </button>
        </Form>
      </Section>

      {/* 3. 账号状态 */}
      <Section title="账号状态">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm">
            <span>当前：</span>
            {user.disabled ? (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-700 dark:bg-red-950 dark:text-red-400">
                🔒 已禁用
              </span>
            ) : (
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700 dark:bg-green-950 dark:text-green-400">
                ✓ 启用中
              </span>
            )}
          </div>
          <Form method="post" className="space-y-2">
            <input type="hidden" name="_intent" value="setDisabled" />
            <div className="flex gap-2">
              <select
                name="disabled"
                defaultValue={user.disabled ? "true" : "false"}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="false">启用</option>
                <option value="true">禁用</option>
              </select>
              <input
                name="disabledReason"
                placeholder="禁用原因（可选）"
                defaultValue={user.disabledReason ?? ""}
                className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
              />
              <button
                type="submit"
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              >
                更新
              </button>
            </div>
          </Form>
        </div>
      </Section>

      {/* 4. 重置密码 */}
      <Section title="重置密码">
        <Form method="post" className="flex items-center gap-2">
          <input type="hidden" name="_intent" value="resetPassword" />
          <input
            name="newPassword"
            type="password"
            minLength={8}
            required
            placeholder="新密码（≥8 字符）"
            className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
          <button
            type="submit"
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
          >
            重置
          </button>
        </Form>
        <p className="mt-1 text-xs text-gray-500">
          ⚠️ 重置后用户需用新密码登录。已签发的 session 仍有效（30 天自然过期）。
        </p>
      </Section>

      {/* 5. 删除用户 */}
      <Section title="危险操作">
        <Form
          method="post"
          onSubmit={(e) => {
            if (
              !confirm(
                `确认删除用户「${user.displayName}」？此操作不可撤销！`
              )
            )
              e.preventDefault();
          }}
        >
          <input type="hidden" name="_intent" value="delete" />
          <button
            type="submit"
            className="rounded-md border border-red-300 px-4 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            删除此用户
          </button>
        </Form>
      </Section>
    </div>
  );
}