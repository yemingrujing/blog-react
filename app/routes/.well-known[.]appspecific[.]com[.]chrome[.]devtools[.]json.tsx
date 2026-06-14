import type { Route } from "./+types/.well-known[.]appspecific[.]com[.]chrome[.]devtools[.]json";

// Chrome DevTools (≥117) 会自动探测 PWA 调试信息用的 manifest。
// 我们不是 PWA，返回 204 No Content 即可。
export function loader(_: Route.LoaderArgs) {
  return new Response(null, { status: 204 });
}
