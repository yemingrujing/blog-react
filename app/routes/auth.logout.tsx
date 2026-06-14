import type { Route } from "./+types/auth.logout";
import { CACHE } from "../lib/cache.server";
import { logout } from "../lib/auth.server";
import { requireSameOrigin } from "../lib/csrf.server";

export function headers() {
  return CACHE.private;
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  return logout(request);
}

// 直接 GET 也允许登出（方便链接点击）
export async function loader({ request }: Route.LoaderArgs) {
  return logout(request);
}