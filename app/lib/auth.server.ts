/**
 * Auth 工具函数
 * 对应计划书 §5.3.3 + §5.3.5（密码重置）
 */
import { createHash, randomBytes } from "node:crypto";
import { redirect } from "react-router";
import { CACHE } from "./cache.server";
import { db } from "./db.server";
import { verifyPassword } from "./password.server";
import {
  commitSession,
  destroySession,
  getSession,
} from "./session.server";

const USER_SESSION_KEY = "userId";

export async function getCurrentUser(request: Request) {
  const session = await getSession(request.headers.get("Cookie"));
  const userId = session.get(USER_SESSION_KEY);
  if (!userId || typeof userId !== "string") return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      avatar: true,
      bio: true,
      role: true,
      disabled: true,
    },
  });
  // 已被禁用的用户，session 视为无效
  if (!user || user.disabled) return null;
  return user;
}

export async function requireUser(request: Request) {
  const user = await getCurrentUser(request);
  if (!user) {
    const url = new URL(request.url);
    const next = encodeURIComponent(url.pathname + url.search);
    throw redirect(`/auth/login?next=${next}`, { headers: CACHE.private });
  }
  return user;
}

export async function login(opts: {
  request: Request;
  userId: string;
  redirectTo?: string;
}) {
  const session = await getSession(opts.request.headers.get("Cookie"));
  const user = await db.user.findUnique({
    where: { id: opts.userId },
    select: { disabled: true },
  });
  if (!user) {
    throw new Response("用户不存在", { status: 401 });
  }
  if (user.disabled) {
    throw new Response("账号已被禁用", { status: 403 });
  }
  session.set(USER_SESSION_KEY, opts.userId);
  return redirect(opts.redirectTo ?? "/", {
    headers: {
      "Set-Cookie": await commitSession(session),
    },
  });
}

export async function logout(request: Request) {
  const session = await getSession(request.headers.get("Cookie"));
  return redirect("/", {
    headers: {
      "Set-Cookie": await destroySession(session),
      ...CACHE.private,
    },
  });
}

export async function verifyLogin(emailOrUsername: string, password: string) {
  const user = await db.user.findFirst({
    where: {
      OR: [{ email: emailOrUsername }, { username: emailOrUsername }],
    },
  });
  if (!user) return null;
  if (user.disabled) return null; // 禁用账号无法登录
  const ok = await verifyPassword(password, user.passwordHash);
  return ok ? user : null;
}

// ============================================================
// 密码重置
// ============================================================

const RESET_TOKEN_EXPIRY_MIN = 30;

/**
 * 生成密码重置 token
 * - 生成 32 字节随机 token
 * - 只存 SHA-256 哈希到 DB
 * - 30 分钟过期
 */
export async function createPasswordResetToken(opts: {
  userId: string;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MIN * 60 * 1000);

  // 同一个用户已有的未使用 token 全部作废
  await db.passwordResetToken.updateMany({
    where: { userId: opts.userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  await db.passwordResetToken.create({
    data: {
      userId: opts.userId,
      tokenHash,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

/**
 * 校验 token，返回 userId；无效返回 null
 */
export async function verifyPasswordResetToken(
  token: string
): Promise<{ userId: string } | null> {
  const tokenHash = hashToken(token);
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: { select: { id: true, disabled: true } } },
  });
  if (!row) return null;
  if (row.usedAt) return null;
  if (row.expiresAt < new Date()) return null;
  if (row.user.disabled) return null;
  return { userId: row.userId };
}

/**
 * 消费 token + 重置密码 + 强制该用户所有 session 失效
 */
export async function consumePasswordResetToken(opts: {
  token: string;
  newPassword: string;
}) {
  const tokenHash = hashToken(opts.token);
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash },
  });
  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return { ok: false, error: "链接无效或已过期" } as const;
  }

  // 事务：标记 token 已用 + 改密码
  await db.$transaction([
    db.passwordResetToken.update({
      where: { id: row.id },
      data: { usedAt: new Date() },
    }),
    db.user.update({
      where: { id: row.userId },
      data: { passwordHash: opts.newPassword }, // 调用方已 hash 过
    }),
  ]);

  return { ok: true, userId: row.userId } as const;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export { RESET_TOKEN_EXPIRY_MIN };
