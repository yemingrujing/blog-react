import { Form, Link, redirect, useActionData, useSearchParams } from "react-router";
import type { Route } from "./+types/auth.reset-password";
import { CACHE } from "../lib/cache.server";
import {
  consumePasswordResetToken,
  verifyPasswordResetToken,
} from "../lib/auth.server";
import { hashPassword } from "../lib/password.server";
import { requireSameOrigin } from "../lib/csrf.server";
import { ResetPasswordSchema } from "../lib/validation";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "重置密码 | MyBlog" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return { valid: false as const };
  }
  const result = await verifyPasswordResetToken(token);
  if (!result) {
    return { valid: false as const };
  }
  return { valid: true as const, token };
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const token = formData.get("token") as string;
  const raw = {
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const result = ResetPasswordSchema.safeParse(raw);
  if (!result.success) {
    return {
      error: result.error.issues[0]?.message ?? "错误",
    };
  }

  const consumed = await consumePasswordResetToken({
    token,
    newPassword: await hashPassword(result.data.newPassword),
  });

  if (!consumed.ok) {
    return { error: consumed.error };
  }

  return redirect("/auth/login?reset=1");
}

export default function ResetPasswordPage({ loaderData }: Route.ComponentProps) {
  const [params] = useSearchParams();
  const actionData = useActionData<typeof action>();
  const token = loaderData.valid
    ? loaderData.token
    : params.get("token") ?? "";

  if (!loaderData.valid) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="mb-6 text-7xl">⚠️</div>
        <h1 className="mb-3 font-serif text-3xl font-bold">链接无效</h1>
        <p className="mb-8 text-gray-600 dark:text-gray-400">
          密码重置链接已过期或已被使用。
        </p>
        <Link
          to="/auth/forgot-password"
          className="inline-block rounded-lg bg-accent-600 px-5 py-2 font-medium text-white hover:bg-accent-700"
        >
          重新申请
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 font-serif text-3xl font-bold">重置密码</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        请输入你的新密码。链接 30 分钟内有效。
      </p>

      <Form method="post" className="space-y-4">
        <input type="hidden" name="token" value={token} />

        {actionData?.error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
            {actionData.error}
          </div>
        )}

        <div>
          <label htmlFor="newPassword" className="mb-1 block text-sm font-medium">新密码</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            minLength={8}
            autoFocus
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
          <p className="mt-1 text-xs text-gray-500">至少 8 个字符</p>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium">确认新密码</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-accent-600 px-4 py-2 font-medium text-white hover:bg-accent-700"
        >
          重置密码
        </button>
      </Form>
    </div>
  );
}