/**
 * Cookie Session 存储
 * 对应计划书 §5.3.2
 * - HttpOnly: 防 XSS 读取
 * - SameSite=Lax: 防 CSRF（Layer 1）
 * - Secure: 生产环境强制 HTTPS
 * - 30 天有效期
 */
import { createCookieSessionStorage } from "react-router";

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  throw new Error("SESSION_SECRET 未设置");
}

export const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "__myblog_session",
    secrets: [sessionSecret],
    sameSite: "lax",
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  },
});

export const { getSession, commitSession, destroySession } = sessionStorage;