import { Form, Link } from "react-router";
import type { Route } from "./+types/auth.forgot-password";
import { CACHE } from "../lib/cache.server";
import { db } from "../lib/db.server";
import { createPasswordResetToken, RESET_TOKEN_EXPIRY_MIN } from "../lib/auth.server";
import { requireSameOrigin } from "../lib/csrf.server";
import { renderPasswordResetEmail, sendEmail } from "../lib/email.server";
import { getSiteSettings } from "../lib/siteSettings.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "忘记密码 | MyBlog" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  // 简单限流：基于 IP 的内存计数器
  const ip = getClientIp(request);
  rateLimitCheck(ip);
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const email = (formData.get("email") as string)?.trim();

  if (!email) {
    return { error: "请输入邮箱" };
  }

  // 限流检查
  const ip = getClientIp(request);
  if (!rateLimitConsume(ip)) {
    return {
      error: "请求过于频繁，请稍后再试（每小时最多 5 次）",
    };
  }

  // 即使用户不存在，也返回成功（防枚举）
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.disabled) {
    const settings = await getSiteSettings();
    const { token } = await createPasswordResetToken({ userId: user.id });
    const resetUrl = `${settings.siteUrl.replace(/\/$/, "")}/auth/reset-password?token=${token}`;
    const emailContent = renderPasswordResetEmail({
      displayName: user.displayName,
      resetUrl,
      expiresInMinutes: RESET_TOKEN_EXPIRY_MIN,
    });
    await sendEmail({
      to: user.email,
      ...emailContent,
    });
  }

  return { ok: true, email };
}

export default function ForgotPasswordPage({ actionData }: Route.ComponentProps) {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-2 font-serif text-3xl font-bold">忘记密码</h1>
      <p className="mb-6 text-gray-600 dark:text-gray-400">
        输入注册邮箱，我们会发送重置链接给你。
      </p>

      {actionData?.ok ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          <p className="font-medium">✓ 重置链接已发送</p>
          <p className="mt-2 text-xs">
            如 <span className="font-mono">{actionData.email}</span>{" "}
            邮箱存在，邮件已发出。请检查邮箱（含垃圾邮件）。
          </p>
          <p className="mt-2 text-xs text-gray-500">
            开发模式下，邮件内容也会输出到服务端日志。
          </p>
        </div>
      ) : (
        <Form method="post" className="space-y-4">
          {actionData?.error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
              {actionData.error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">邮箱</label>
            <input
              name="email"
              type="email"
              required
              autoFocus
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-accent-600 px-4 py-2 font-medium text-white hover:bg-accent-700"
          >
            发送重置链接
          </button>
        </Form>
      )}

      <p className="mt-6 text-center text-sm text-gray-500">
        <Link to="/auth/login" className="hover:underline">
          ← 回到登录
        </Link>
      </p>
    </div>
  );
}

// ============================================================
// 简易内存限流（5 次/小时/IP）
// 生产环境应替换为 Redis 等持久化方案
// ============================================================
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

const ipHits = new Map<string, number[]>();

function rateLimitCheck(_ip: string) {
  // 限流检查在 loader 中不需要做什么（避免泄露），实际操作在 action 中
  return;
}

function rateLimitConsume(ip: string): boolean {
  const now = Date.now();
  const hits = (ipHits.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (hits.length >= RATE_LIMIT_MAX) {
    return false;
  }
  hits.push(now);
  ipHits.set(ip, hits);
  return true;
}

function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}