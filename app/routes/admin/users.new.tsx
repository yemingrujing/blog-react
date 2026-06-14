import { Form, Link, redirect } from "react-router";
import type { Route } from "./+types/users.new";
import { FormField } from "../../components/FormField";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";
import { requireAdmin } from "../../lib/admin.server";
import { requireSameOrigin } from "../../lib/csrf.server";
import { hashPassword } from "../../lib/password.server";
import { RegisterSchema } from "../../lib/validation";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "新建用户 | MyBlog Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  await requireAdmin(request);
  const formData = await request.formData();
  const raw = Object.fromEntries(formData);
  const role = (raw.role as string) || "USER";

  // 复用 Register 校验 + 加上角色
  const result = RegisterSchema.safeParse(raw);
  if (!result.success) {
    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      errors[issue.path[0] as string] = issue.message;
    }
    return { errors, values: raw };
  }

  if (!["USER", "AUTHOR", "ADMIN"].includes(role)) {
    return { errors: { form: "非法角色" }, values: raw };
  }

  const existing = await db.user.findFirst({
    where: { OR: [{ email: result.data.email }, { username: result.data.username }] },
  });
  if (existing) {
    const errors: Record<string, string> = {};
    if (existing.email === result.data.email) errors.email = "该邮箱已注册";
    if (existing.username === result.data.username)
      errors.username = "该用户名已被占用";
    return { errors, values: raw };
  }

  const user = await db.user.create({
    data: {
      email: result.data.email,
      username: result.data.username,
      displayName: result.data.displayName,
      passwordHash: await hashPassword(result.data.password),
      role: role as "USER" | "AUTHOR" | "ADMIN",
    },
  });

  return redirect(`/admin/users?created=${user.username}`);
}

export default function AdminNewUser({ actionData }: Route.ComponentProps) {
  const errors = actionData?.errors ?? {};
  const values = (actionData?.values ?? {}) as Record<string, FormDataEntryValue>;

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">新建用户</h1>
        <Link to="/admin/users" className="text-sm text-gray-500 hover:underline">
          ← 返回列表
        </Link>
      </div>

      {errors.form && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          {errors.form}
        </div>
      )}

      <Form method="post" className="space-y-4">
        <FormField
          label="邮箱 *"
          name="email"
          type="email"
          required
          defaultValue={values.email as string}
          error={errors.email}
        />
        <FormField
          label="用户名 *"
          name="username"
          type="text"
          required
          pattern="[a-zA-Z0-9_-]+"
          defaultValue={values.username as string}
          error={errors.username}
        />
        <FormField
          label="昵称 *"
          name="displayName"
          type="text"
          required
          defaultValue={values.displayName as string}
          error={errors.displayName}
        />
        <FormField
          label="密码 *"
          name="password"
          type="password"
          required
          minLength={8}
          error={errors.password}
          hint="至少 8 个字符"
        />
        <div>
          <label className="mb-1 block text-sm font-medium">角色 *</label>
          <select
            name="role"
            defaultValue={(values.role as string) ?? "USER"}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="USER">读者</option>
            <option value="AUTHOR">作者</option>
            <option value="ADMIN">管理员</option>
          </select>
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            className="rounded-lg bg-accent-600 px-6 py-2 font-medium text-white hover:bg-accent-700"
          >
            创建
          </button>
          <Link
            to="/admin/users"
            className="rounded-lg border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            取消
          </Link>
        </div>
      </Form>
    </div>
  );
}