import { Link } from "react-router";
import type { Route } from "./+types/_index";
import { CACHE } from "../../lib/cache.server";
import { db } from "../../lib/db.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "仪表盘 | MyBlog Admin" }];
}

export async function loader(_: Route.LoaderArgs) {
  const [
    postCount,
    publishedCount,
    draftCount,
    userCount,
    tagCount,
    categoryCount,
    commentCount,
    pendingCommentCount,
  ] = await Promise.all([
    db.post.count(),
    db.post.count({ where: { status: "PUBLISHED" } }),
    db.post.count({ where: { status: "DRAFT" } }),
    db.user.count(),
    db.tag.count(),
    db.category.count(),
    db.comment.count(),
    db.comment.count({ where: { approved: false } }),
  ]);

  // 7 天内每天发布的文章数
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentPosts = await db.post.findMany({
    where: { createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true },
  });

  const dailyCount: Record<string, number> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dailyCount[d.toISOString().slice(0, 10)] = 0;
  }
  for (const p of recentPosts) {
    const key = p.createdAt.toISOString().slice(0, 10);
    if (key in dailyCount) dailyCount[key]++;
  }

  const [recentComments, latestPosts] = await Promise.all([
    db.comment.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        author: { select: { displayName: true, username: true } },
        post: { select: { slug: true, title: true } },
      },
    }),
    db.post.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
        viewCount: true,
      },
    }),
  ]);

  return {
    stats: {
      postCount,
      publishedCount,
      draftCount,
      userCount,
      tagCount,
      categoryCount,
      commentCount,
      pendingCommentCount,
    },
    dailyCount,
    recentComments,
    latestPosts,
  };
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { stats, dailyCount, recentComments, latestPosts } = loaderData;

  const cards = [
    { label: "文章总数", value: stats.postCount, color: "blue", href: "/admin/posts" },
    { label: "已发布", value: stats.publishedCount, color: "green", href: "/admin/posts?status=published" },
    { label: "草稿", value: stats.draftCount, color: "amber", href: "/admin/posts?status=draft" },
    { label: "用户", value: stats.userCount, color: "purple", href: "/admin/users" },
    { label: "分类", value: stats.categoryCount, color: "rose" },
    { label: "标签", value: stats.tagCount, color: "rose" },
    {
      label: "评论",
      value: stats.commentCount,
      color: "indigo",
      href: "/admin/comments",
    },
    {
      label: "待审核",
      value: stats.pendingCommentCount,
      color: "amber",
      href: "/admin/comments?filter=pending",
    },
  ];

  const maxDaily = Math.max(...Object.values(dailyCount), 1);

  return (
    <div>
      <h1 className="mb-6 font-serif text-3xl font-bold">仪表盘</h1>

      {/* Stats grid */}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => {
          const inner = (
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div className="text-xs uppercase tracking-wide text-gray-500">
                {c.label}
              </div>
              <div className="mt-1 font-serif text-3xl font-bold">{c.value}</div>
            </div>
          );
          return c.href ? (
            <Link key={c.label} to={c.href}>
              {inner}
            </Link>
          ) : (
            <div key={c.label}>{inner}</div>
          );
        })}
      </div>

      {/* 7 天文章柱状图 */}
      <section className="mb-8">
        <h2 className="mb-3 font-serif text-lg font-bold">最近 7 天文章产出</h2>
        <div className="flex h-32 items-end gap-2 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          {Object.entries(dailyCount)
            .reverse()
            .map(([day, count]) => (
              <div key={day} className="flex flex-1 flex-col items-center gap-1">
                <div className="text-xs font-medium">{count}</div>
                <div
                  className="w-full rounded-t bg-accent-500 transition-all"
                  style={{ height: `${(count / maxDaily) * 80}px` }}
                />
                <div className="text-[10px] text-gray-500">
                  {day.slice(5)}
                </div>
              </div>
            ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* 最近更新文章 */}
        <section>
          <h2 className="mb-3 font-serif text-lg font-bold">最近更新文章</h2>
          <ul className="space-y-2">
            {latestPosts.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900"
              >
                <Link
                  to={`/admin/posts/${p.id}/edit`}
                  className="flex-1 truncate hover:text-accent-600"
                >
                  {p.title}
                </Link>
                <span className="text-xs text-gray-500">
                  {new Date(p.updatedAt).toLocaleDateString("zh-CN")}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 最近评论 */}
        <section>
          <h2 className="mb-3 font-serif text-lg font-bold">最近评论</h2>
          {recentComments.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              暂无评论
            </p>
          ) : (
            <ul className="space-y-2">
              {recentComments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-900"
                >
                  <div className="flex items-center gap-1 text-xs">
                    <span className="font-medium">{c.author.displayName}</span>
                    <span className="text-gray-400">评论</span>
                    <Link
                      to={`/posts/${c.post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate text-accent-600 hover:underline"
                    >
                      {c.post.title}
                    </Link>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-gray-400">
                    {c.content}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}