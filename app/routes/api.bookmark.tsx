import type { Route } from "./+types/api.bookmark";
import { db } from "../lib/db.server";
import { getCurrentUser } from "../lib/auth.server";
import { requireSameOrigin } from "../lib/csrf.server";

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

  const existing = await db.bookmark.findUnique({
    where: { postId_userId: { postId, userId: user.id } },
  });

  if (existing) {
    await db.bookmark.delete({ where: { id: existing.id } });
  } else {
    await db.bookmark.create({
      data: { postId, userId: user.id },
    });
  }

  const count = await db.bookmark.count({ where: { postId } });
  return Response.json({
    ok: true,
    bookmarked: !existing,
    count,
  });
}