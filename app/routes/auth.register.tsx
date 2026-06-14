import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/auth.register";
import { FormField } from "../components/FormField";
import { CACHE } from "../lib/cache.server";
import { db } from "../lib/db.server";
import { hashPassword } from "../lib/password.server";
import { login } from "../lib/auth.server";
import { RegisterSchema } from "../lib/validation";
import { requireSameOrigin } from "../lib/csrf.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "注册 | MyBlog" }];
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const raw = Object.fromEntries(formData);

  const result = RegisterSchema.safeParse(raw);
  if (!result.success) {
    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      errors[issue.path[0] as string] = issue.message;
    }
    return { errors, values: raw };
  }

  const { email, username, displayName, password } = result.data;

  // 查重
  const existing = await db.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });
  if (existing) {
    const errors: Record<string, string> = {};
    if (existing.email === email) errors.email = "该邮箱已注册";
    if (existing.username === username) errors.username = "该用户名已被占用";
    return { errors, values: raw };
  }

  const user = await db.user.create({
    data: {
      email,
      username,
      displayName,
      passwordHash: await hashPassword(password),
      role: "USER",
    },
  });

  // 自动登录
  return login({ request, userId: user.id, redirectTo: "/" });
}

export default function RegisterPage() {
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};
  const values = actionData?.values ?? {};

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 font-serif text-3xl font-bold">创建账号</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        已有账号？{" "}
        <Link to="/auth/login" className="text-accent-600 hover:underline">
          直接登录
        </Link>
      </p>

      <Form method="post" className="space-y-4">
        <FormField
          label="邮箱"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={values.email as string}
          error={errors.email}
        />
        <FormField
          label="用户名"
          name="username"
          type="text"
          required
          autoComplete="username"
          pattern="[a-zA-Z0-9_-]+"
          defaultValue={values.username as string}
          error={errors.username}
        />
        <FormField
          label="昵称"
          name="displayName"
          type="text"
          required
          autoComplete="nickname"
          defaultValue={values.displayName as string}
          error={errors.displayName}
        />
        <FormField
          label="密码"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          error={errors.password}
        />
        <p className="text-xs text-gray-500">密码至少 8 个字符</p>

        <button
          type="submit"
          className="w-full rounded-lg bg-accent-600 px-4 py-2 font-medium text-white hover:bg-accent-700"
        >
          注册
        </button>
      </Form>
    </div>
  );
}