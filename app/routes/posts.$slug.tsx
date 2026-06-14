import { Link } from "react-router";
import type { Route } from "./+types/posts.$slug";
import { Markdown } from "../components/Markdown";
import { CommentForm } from "../components/CommentForm";
import { CommentList, type CommentItem } from "../components/CommentList";
import { LikeButton, BookmarkButton } from "../components/ActionButtons";
import { db } from "../lib/db.server";
import { getCurrentUser } from "../lib/auth.server";
import { requireSameOrigin } from "../lib/csrf.server";
import { CommentSchema } from "../lib/validation";
import { renderCommentMarkdown } from "../lib/comment.server";
import { CACHE } from "../lib/cache.server";

export function headers() {
  return CACHE.publicShort;
}

export function meta({ data }: Route.MetaArgs) {
  if (!data?.post) {
    return [{ title: "文章不存在" }];
  }
  const ldJson = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: data.post.title,
    description: data.post.excerpt ?? "",
    datePublished: data.post.publishedAt,
    dateModified: data.post.updatedAt,
    author: {
      "@type": "Person",
      name: data.post.author.displayName,
    },
    publisher: {
      "@type": "Organization",
      name: "MyBlog",
    },
    ...(data.post.cover ? { image: data.post.cover } : {}),
    keywords: data.post.tags.map((t: any) => t.name).join(", "),
  };

  return [
    { title: `${data.post.title} | MyBlog` },
    { name: "description", content: data.post.excerpt ?? "" },
    { name: "author", content: data.post.author.displayName },
    { property: "og:title", content: data.post.title },
    { property: "og:type", content: "article" },
    { property: "og:description", content: data.post.excerpt ?? "" },
    ...(data.post.cover
      ? [{ property: "og:image", content: data.post.cover }]
      : []),
    { name: "twitter:card", content: data.post.cover ? "summary_large_image" : "summary" },
    {
      tagName: "link",
      rel: "canonical",
      href: `/posts/${data.post.slug}`,
    },
    {
      "script:ld+json": ldJson,
    },
  ];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const post = await db.post.findUnique({
    where: { slug: params.slug },
    include: {
      author: { select: { displayName: true, username: true } },
      category: { select: { name: true, slug: true } },
      tags: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!post || post.status !== "PUBLISHED") {
    throw new Response("文章不存在", { status: 404 });
  }

  // 异步递增 viewCount（不阻塞渲染）
  void db.post
    .update({
      where: { id: post.id },
      data: { viewCount: { increment: 1 } },
    })
    .catch(() => {
      /* 忽略 */
    });

  // 评论（拉全部，服务端构建树，最多 3 层）
  const allComments = await db.comment.findMany({
    where: { postId: post.id },
    orderBy: { createdAt: "asc" }, // 升序便于构建树时排序回复
    include: {
      author: {
        select: { id: true, displayName: true, username: true, avatar: true },
      },
    },
  });

  // 构建嵌套树（最多 3 层；超过的拍平到上一层）
  type CommentNode = CommentItem & { replies: CommentNode[] };
  const byParent = new Map<string | null, CommentNode[]>();
  for (const c of allComments) {
    const node: CommentNode = {
      id: c.id,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      author: c.author,
      parentId: c.parentId,
      replies: [],
    };
    const pid = c.parentId;
    if (!byParent.has(pid)) byParent.set(pid, []);
    byParent.get(pid)!.push(node);
  }

  const buildTree = (parentId: string | null, depth: number): CommentNode[] => {
    const children = byParent.get(parentId) ?? [];
    return children.map((c) => {
      if (depth >= 2) {
        // 已达 max depth，子回复拍平
        const flattened = collectAllDescendants(c);
        return { ...c, replies: flattened };
      }
      return { ...c, replies: buildTree(c.id, depth + 1) };
    });
  };
  const collectAllDescendants = (node: CommentNode): CommentNode[] => {
    const direct = byParent.get(node.id) ?? [];
    const result: CommentNode[] = [];
    for (const child of direct) {
      result.push({ ...child, replies: [] });
      result.push(...collectAllDescendants(child));
    }
    return result;
  };

  const commentTree = buildTree(null, 0);

  // 当前用户
  const user = await getCurrentUser(request);

  // 点赞 / 收藏数
  const [likeCount, bookmarkCount] = await Promise.all([
    db.like.count({ where: { postId: post.id } }),
    db.bookmark.count({ where: { postId: post.id } }),
  ]);

  let liked = false;
  let bookmarked = false;
  if (user) {
    const [l, b] = await Promise.all([
      db.like.findUnique({
        where: { postId_userId: { postId: post.id, userId: user.id } },
      }),
      db.bookmark.findUnique({
        where: { postId_userId: { postId: post.id, userId: user.id } },
      }),
    ]);
    liked = !!l;
    bookmarked = !!b;
  }

  // 推荐文章：同标签的最近 4 篇
  const tagIds = post.tags.map((t) => t.id);
  const related =
    tagIds.length > 0
      ? await db.post.findMany({
          where: {
            id: { not: post.id },
            status: "PUBLISHED",
            tags: { some: { id: { in: tagIds } } },
          },
          orderBy: { publishedAt: "desc" },
          take: 4,
          select: {
            id: true,
            slug: true,
            title: true,
            publishedAt: true,
            category: { select: { name: true, slug: true } },
          },
        })
      : [];

  return {
    post,
    related,
    comments: commentTree.map((c) => ({
      ...c,
      contentHtml: renderCommentMarkdown(c.content ?? ""),
      // 移除 content 字段避免泄漏原始 markdown（前端只用 contentHtml）
    })),
    currentUser: user,
    likeCount,
    bookmarkCount,
    liked,
    bookmarked,
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireSameOrigin(request);
  const formData = await request.formData();
  const intent = formData.get("_intent");
  const user = await getCurrentUser(request);

  const post = await db.post.findUnique({
    where: { slug: params.slug },
    select: { id: true },
  });
  if (!post) throw new Response("文章不存在", { status: 404 });

  /** 计算评论所在层级（顶层 = 1） */
  async function getCommentDepth(commentId: string): Promise<number> {
    let depth = 1;
    let cur = await db.comment.findUnique({
      where: { id: commentId },
      select: { parentId: true },
    });
    while (cur?.parentId) {
      depth++;
      cur = await db.comment.findUnique({
        where: { id: cur.parentId },
        select: { parentId: true },
      });
      if (depth > 10) break; // 防止异常循环
    }
    return depth;
  }

  if (intent === "createComment") {
    if (!user) {
      return { ok: false, error: "请先登录" };
    }
    const parsed = CommentSchema.safeParse({
      content: formData.get("content"),
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "错误" };
    }

    // 校验 parentId：必须是同一篇文章下、未禁用、且层级 ≤ 3
    const parentIdRaw = formData.get("parentId") as string | null;
    let parentId: string | null = null;
    if (parentIdRaw) {
      const parent = await db.comment.findUnique({ where: { id: parentIdRaw } });
      if (!parent || parent.postId !== post.id) {
        return { ok: false, error: "父评论无效" };
      }
      // 已经是 3 层，不允许再回复（直接拍平）
      const depth = await getCommentDepth(parentIdRaw);
      if (depth >= 3) {
        // 拍平到祖父评论
        parentId = parent.parentId;
      } else {
        parentId = parentIdRaw;
      }
    }

    await db.comment.create({
      data: {
        postId: post.id,
        authorId: user.id,
        content: parsed.data.content,
        parentId,
      },
    });
    return { ok: true };
  }

  if (intent === "deleteComment") {
    const commentId = formData.get("commentId") as string;
    if (!user) return { ok: false, error: "请先登录" };
    const comment = await db.comment.findUnique({ where: { id: commentId } });
    if (!comment) return { ok: false, error: "评论不存在" };
    if (comment.authorId !== user.id && user.role !== "ADMIN") {
      return { ok: false, error: "无权删除" };
    }
    await db.comment.delete({ where: { id: commentId } });
    return { ok: true };
  }

  return { ok: false, error: "未知操作" };
}

export default function PostPage({ loaderData }: Route.ComponentProps) {
  const {
    post,
    related,
    comments,
    currentUser,
    likeCount,
    bookmarkCount,
    liked,
    bookmarked,
  } = loaderData;
  const dateStr = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      {/* Header */}
      <header className="mb-8">
        {post.category && (
          <Link
            to={`/categories/${post.category.slug}`}
            className="mb-3 inline-block text-sm font-medium uppercase tracking-wide text-accent-600 hover:underline dark:text-accent-400"
          >
            {post.category.name}
          </Link>
        )}
        <h1 className="mb-4 font-serif text-4xl font-bold leading-tight md:text-5xl">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <span>{post.author.displayName}</span>
          <span>·</span>
          <span>{dateStr}</span>
          <span>·</span>
          <span>{post.viewCount + 1} 次阅读</span>
        </div>
        {post.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag.slug}
                to={`/tags/${tag.slug}`}
                className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Cover */}
      {post.cover && (
        <img
          src={post.cover}
          alt={post.title}
          loading="lazy"
          decoding="async"
          sizes="(max-width: 768px) 100vw, 768px"
          className="mb-8 aspect-video w-full rounded-xl object-cover"
        />
      )}

      {/* Content */}
      <Markdown html={post.contentHtml} />

      {/* Actions */}
      <div className="mt-10 flex items-center gap-3 border-t border-gray-200 pt-6 dark:border-gray-800">
        <LikeButton
          postId={post.id}
          initialCount={likeCount}
          initialLiked={liked}
        />
        <BookmarkButton
          postId={post.id}
          initialCount={bookmarkCount}
          initialBookmarked={bookmarked}
        />
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-gray-200 pt-8 dark:border-gray-800">
          <h2 className="mb-4 font-serif text-2xl font-bold">相关文章</h2>
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link
                  to={`/posts/${r.slug}`}
                  className="block rounded-lg border border-gray-200 p-4 transition-colors hover:border-accent-400 dark:border-gray-800 dark:hover:border-accent-600"
                >
                  <h3 className="mb-1 font-serif font-semibold">{r.title}</h3>
                  {r.category && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {r.category.name}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Comments */}
      <section className="mt-16 border-t border-gray-200 pt-8 dark:border-gray-800">
        <h2 className="mb-6 font-serif text-2xl font-bold">
          评论 ({comments.length})
        </h2>
        <div className="mb-8">
          <CommentForm
            postId={post.slug}
            loggedIn={!!currentUser}
          />
        </div>
        <CommentList
          comments={comments}
          currentUserId={currentUser?.id ?? null}
          isAdmin={currentUser?.role === "ADMIN"}
          postSlug={post.slug}
        />
      </section>
    </article>
  );
}