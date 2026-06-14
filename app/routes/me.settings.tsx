import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/me.settings";
import { Section } from "../components/Section";
import { requireUser } from "../lib/auth.server";
import { CACHE } from "../lib/cache.server";
import { db } from "../lib/db.server";
import { requireSameOrigin } from "../lib/csrf.server";
import { hashPassword, verifyPassword } from "../lib/password.server";
import { saveAvatar, getAvatarPath } from "../lib/upload.server";
import { unlink } from "node:fs/promises";
import { PasswordChangeSchema, ProfileSchema } from "../lib/validation";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "个人设置 | MyBlog" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      bio: user.bio ?? "",
      avatar: user.avatar ?? "",
    },
  };
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const me = await requireUser(request);
  const formData = await request.formData();
  const intent = formData.get("_intent") as string;

  // ----- 1. 资料 -----
  if (intent === "updateProfile") {
    const parsed = ProfileSchema.safeParse({
      displayName: formData.get("displayName"),
      bio: formData.get("bio"),
    });
    if (!parsed.success) {
      return {
        ok: false,
        section: "profile",
        error: parsed.error.issues[0]?.message ?? "错误",
      };
    }
    await db.user.update({
      where: { id: me.id },
      data: parsed.data,
    });
    return { ok: true, section: "profile" };
  }

  // ----- 2. 头像上传 -----
  if (intent === "uploadAvatar") {
    const file = formData.get("avatar");
    if (!(file instanceof File)) {
      return { ok: false, section: "avatar", error: "请选择文件" };
    }
    const result = await saveAvatar(file, me.id);
    if (!result.ok || !result.url) {
      return { ok: false, section: "avatar", error: result.error };
    }

    // 清理旧头像
    const current = await db.user.findUnique({
      where: { id: me.id },
      select: { avatar: true },
    });
    await db.user.update({
      where: { id: me.id },
      data: { avatar: result.url },
    });
    if (current?.avatar) {
      const oldPath = getAvatarPath(current.avatar);
      if (oldPath) {
        await unlink(oldPath).catch(() => {
          /* ignore */
        });
      }
    }
    return { ok: true, section: "avatar", avatarUrl: result.url };
  }

  // ----- 3. 移除头像 -----
  if (intent === "removeAvatar") {
    const current = await db.user.findUnique({
      where: { id: me.id },
      select: { avatar: true },
    });
    if (current?.avatar) {
      const path = getAvatarPath(current.avatar);
      if (path) {
        await unlink(path).catch(() => {});
      }
    }
    await db.user.update({
      where: { id: me.id },
      data: { avatar: null },
    });
    return { ok: true, section: "avatar", avatarUrl: "" };
  }

  // ----- 4. 修改密码 -----
  if (intent === "changePassword") {
    const parsed = PasswordChangeSchema.safeParse({
      currentPassword: formData.get("currentPassword"),
      newPassword: formData.get("newPassword"),
      confirmPassword: formData.get("confirmPassword"),
    });
    if (!parsed.success) {
      return {
        ok: false,
        section: "password",
        error: parsed.error.issues[0]?.message ?? "错误",
      };
    }
    // 验证当前密码
    const user = await db.user.findUnique({ where: { id: me.id } });
    if (!user) return { ok: false, section: "password", error: "用户不存在" };
    const ok = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!ok) {
      return { ok: false, section: "password", error: "当前密码不正确" };
    }
    await db.user.update({
      where: { id: me.id },
      data: { passwordHash: await hashPassword(parsed.data.newPassword) },
    });
    return { ok: true, section: "password" };
  }

  return { ok: false, error: "未知操作" };
}

export default function MeSettings({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;
  const actionData = useActionData<typeof action>();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">个人设置</h1>
        <Link
          to="/me"
          className="text-sm text-gray-500 hover:underline"
        >
          ← 返回个人中心
        </Link>
      </header>

      {/* ============ 头像 ============ */}
      <Section title="头像">
        <div className="flex items-center gap-4">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.displayName}
              className="h-20 w-20 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent-100 font-serif text-2xl text-accent-700 dark:bg-accent-950 dark:text-accent-300">
              {user.displayName[0]?.toUpperCase() ?? "?"}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Form method="post" encType="multipart/form-data">
              <input type="hidden" name="_intent" value="uploadAvatar" />
              <label className="cursor-pointer rounded-md bg-accent-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-700">
                上传新头像
                <input
                  type="file"
                  name="avatar"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.currentTarget.form) {
                      e.currentTarget.form.requestSubmit();
                    }
                  }}
                />
              </label>
            </Form>
            {user.avatar && (
              <Form method="post">
                <input type="hidden" name="_intent" value="removeAvatar" />
                <button
                  type="submit"
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                >
                  移除头像
                </button>
              </Form>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          支持 jpg/png/gif/webp，文件 ≤ 2MB
        </p>
        {actionData?.ok && actionData.section === "avatar" && (
          <p className="mt-2 text-xs text-green-600">✓ 头像已更新</p>
        )}
        {actionData?.ok === false && actionData.section === "avatar" && (
          <p className="mt-2 text-xs text-red-500">✗ {actionData.error}</p>
        )}
      </Section>

      {/* ============ 资料 ============ */}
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
              defaultValue={user.bio}
              rows={2}
              maxLength={500}
              placeholder="一句话介绍自己"
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          {actionData?.ok && actionData.section === "profile" && (
            <p className="text-xs text-green-600">✓ 已保存</p>
          )}
          {actionData?.ok === false && actionData.section === "profile" && (
            <p className="text-xs text-red-500">✗ {actionData.error}</p>
          )}
          <button
            type="submit"
            className="rounded-md bg-accent-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-700"
          >
            保存资料
          </button>
        </Form>
      </Section>

      {/* ============ 修改密码 ============ */}
      <Section title="修改密码">
        <Form method="post" className="space-y-3">
          <input type="hidden" name="_intent" value="changePassword" />
          <div>
            <label htmlFor="currentPassword" className="sr-only">当前密码</label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              required
              placeholder="当前密码"
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label htmlFor="newPassword-pw" className="sr-only">新密码</label>
            <input
              id="newPassword-pw"
              name="newPassword"
              type="password"
              required
              minLength={8}
              placeholder="新密码（≥ 8 字符）"
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword-pw" className="sr-only">确认新密码</label>
            <input
              id="confirmPassword-pw"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              placeholder="确认新密码"
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          {actionData?.ok && actionData.section === "password" && (
            <p className="text-xs text-green-600">✓ 密码已更新</p>
          )}
          {actionData?.ok === false && actionData.section === "password" && (
            <p className="text-xs text-red-500">✗ {actionData.error}</p>
          )}
          <button
            type="submit"
            className="rounded-md bg-accent-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-700"
          >
            修改密码
          </button>
        </Form>
      </Section>
    </div>
  );
}