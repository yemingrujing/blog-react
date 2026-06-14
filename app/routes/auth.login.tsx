import { Form, Link, useActionData, useSearchParams } from "react-router";
import type { Route } from "./+types/auth.login";
import { login, verifyLogin } from "../lib/auth.server";
import { CACHE } from "../lib/cache.server";
import { LoginSchema } from "../lib/validation";
import { requireSameOrigin } from "../lib/csrf.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "登录 | MyBlog" }];
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const next = (formData.get("next") as string) || "/";
  const raw = {
    emailOrUsername: formData.get("emailOrUsername"),
    password: formData.get("password"),
  };

  const result = LoginSchema.safeParse(raw);
  if (!result.success) {
    const errors: Record<string, string> = { form: "请填写完整" };
    return { errors, values: raw };
  }

  const user = await verifyLogin(
    result.data.emailOrUsername,
    result.data.password
  );
  if (!user) {
    return {
      errors: { form: "邮箱/用户名或密码错误" },
      values: raw,
    };
  }

  return login({ request, userId: user.id, redirectTo: next });
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();
  const [params] = useSearchParams();
  const next = params.get("next") ?? "/";
  const errors = actionData?.errors ?? {};
  const values = (actionData?.values ?? {}) as Record<string, FormDataEntryValue>;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 font-serif text-3xl font-bold">登录</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        没有账号？{" "}
        <Link
          to={`/auth/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-accent-600 hover:underline"
        >
          注册一个
        </Link>
      </p>

      <Form method="post" className="space-y-4">
        <input type="hidden" name="next" value={next} />

        {errors.form && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
            {errors.form}
          </div>
        )}

        <div>
          <label htmlFor="emailOrUsername" className="mb-1 block text-sm font-medium">
            邮箱或用户名
          </label>
          <input
            id="emailOrUsername"
            name="emailOrUsername"
            type="text"
            required
            autoFocus
            autoComplete="username"
            defaultValue={values.emailOrUsername as string}
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">密码</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-accent-600 px-4 py-2 font-medium text-white hover:bg-accent-700"
        >
          登录
        </button>
      </Form>

      <p className="mt-6 text-center text-sm text-gray-500">
        <Link
          to="/auth/forgot-password"
          className="text-accent-600 hover:underline"
        >
          忘记密码？
        </Link>
        <span className="mx-2">·</span>
        <Link to="/" className="hover:underline">
          ← 回到首页
        </Link>
      </p>
    </div>
  );
}