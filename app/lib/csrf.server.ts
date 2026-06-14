/**
 * CSRF Layer 2 防御 — Origin / Referer 校验
 * 对应计划书 §5.3.4
 *
 * Layer 1: SameSite=Lax Cookie（已通过 session.server.ts 配置）
 * Layer 2: 本中间件 — 所有非 GET/HEAD 请求必须带合法 Origin
 * Layer 3: 高危操作 CSRF Token（暂未启用）
 */
export async function requireSameOrigin(request: Request) {
  if (
    request.method === "GET" ||
    request.method === "HEAD" ||
    request.method === "OPTIONS"
  ) {
    return;
  }

  const origin = request.headers.get("Origin");
  const referer = request.headers.get("Referer");
  const source = origin ?? (referer ? new URL(referer).origin : null);

  const expected = process.env.APP_URL ?? "http://localhost:5173";

  if (!source) {
    throw new Response("CSRF check failed: missing Origin", { status: 403 });
  }

  if (!source.startsWith(expected)) {
    // 调试期打印，方便排查端口/协议不匹配
    console.warn(
      `[csrf] origin ${source} rejected, expected prefix ${expected}`
    );
    throw new Response(
      `CSRF check failed: origin ${source} not allowed`,
      { status: 403 }
    );
  }
}