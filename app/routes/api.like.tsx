import type { Route } from "./+types/api.like";
import { db } from "../lib/db.server";
import { getCurrentUser } from "../lib/auth.server";
import { requireSameOrigin } from "../lib/csrf.server";

/**
 * POST /api/like  body: postId
 * - 已点赞 → 取消点赞
 * - 未点赞 → 点赞
 * 返回 { liked: boolean, count: number }
 */
export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const user = await getCurrentUser(request);
  if (!user) {
    return Response.json({ error: "请先登录" }, { status: 401 });
  }

  const formData = await request.formData();
  const postId = formData.get("postId") as string;
  if (!postId) {
    return Response.json({ error: "postId 必填" }, { status: 400 });
  }

  const existing = await db.like.findUnique({
    where: { postId_userId: { postId, userId: user.id } },
  });

  if (existing) {
    await db.like.delete({ where: { id: existing.id } });
  } else {
    await db.like.create({
      data: { postId, userId: user.id },
    });
  }

  const count = await db.like.count({ where: { postId } });
  return Response.json({
    ok: true,
    liked: !existing,
    count,
  });
}