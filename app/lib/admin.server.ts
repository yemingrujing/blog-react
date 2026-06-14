/**
 * Admin 鉴权
 * 通过 Cookie Session 取当前用户
 * 角色必须是 ADMIN 才能进入后台
 */
import { redirect } from "react-router";
import { CACHE } from "./cache.server";
import { getCurrentUser } from "./auth.server";

export async function requireAdmin(request: Request) {
  const user = await getCurrentUser(request);
  if (!user) {
    const url = new URL(request.url);
    throw redirect(`/auth/login?next=${encodeURIComponent(url.pathname)}`, {
      headers: CACHE.private,
    });
  }
  if (user.role !== "ADMIN") {
    throw new Response("Forbidden: 需要管理员权限", {
      status: 403,
      headers: CACHE.private,
    });
  }
  return user;
}