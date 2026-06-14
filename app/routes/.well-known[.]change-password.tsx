import type { Route } from "./+types/.well-known[.]change-password";

/**
 * W3C "A Well-Known URL for Changing Passwords"
 * https://w3c.github.io/webappsec-change-password-url/
 *
 * Chrome / Edge / Safari 密码管理器会自动发现这个端点，
 * 在自动填充下拉里加一个"更改密码"入口。
 *
 * 必须是 JSON，Content-Type: application/json
 */
export function loader(_: Route.LoaderArgs) {
  const baseUrl = process.env.APP_URL ?? "http://localhost:5173";
  return new Response(
    JSON.stringify({
      // 绝对 URL，密码管理器直接跳转
      url: `${baseUrl}/me/settings`,
      // 可选：账号恢复、找回密码、客服联系等
      // 从安全考虑，login_required 表示需要登录后才能改密
    }),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        // 公开资源，可以缓存
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
