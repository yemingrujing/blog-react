import { Link } from "react-router";
import type { Route } from "./+types/me._index";
import { requireUser } from "../lib/auth.server";
import { CACHE } from "../lib/cache.server";
import { db } from "../lib/db.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "个人中心 | MyBlog" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);

  const [commentCount, likeCount, bookmarkCount] = await Promise.all([
    db.comment.count({ where: { authorId: user.id } }),
    db.like.count({ where: { userId: user.id } }),
    db.bookmark.count({ where: { userId: user.id } }),
  ]);

  const recentComments = await db.comment.findMany({
    where: { authorId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      post: { select: { slug: true, title: true } },
    },
  });

  return {
    user,
    stats: { commentCount, likeCount, bookmarkCount },
    recentComments,
  };
}

export default function MeIndex({ loaderData }: Route.ComponentProps) {
  const { user, stats, recentComments } = loaderData;

  const cards = [
    { label: "我的评论", value: stats.commentCount, href: null },
    { label: "我的点赞", value: stats.likeCount, href: null },
    {
      label: "我的收藏",
      value: stats.bookmarkCount,
      href: "/me/bookmarks",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-8 flex items-start gap-4">
        {user.avatar ? (
          <img
            src={user.avatar}
            alt={user.displayName}
            className="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent-100 font-serif text-2xl text-accent-700 dark:bg-accent-950 dark:text-accent-300">
            {user.displayName[0]?.toUpperCase() ?? "?"}
          </div>
        )}
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-bold">{user.displayName}</h1>
          <p className="text-gray-500">@{user.username} · {user.email}</p>
          {user.bio && (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              {user.bio}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Link
            to="/me/settings"
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            ⚙ 设置
          </Link>
          <Link
            to="/auth/logout"
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            登出
          </Link>
        </div>
      </header>

      <div className="mb-8 grid grid-cols-3 gap-4">
        {cards.map((c) => {
          const inner = (
            <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
              <div className="text-xs uppercase text-gray-500">{c.label}</div>
              <div className="mt-1 font-serif text-3xl font-bold">
                {c.value}
              </div>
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

      <section>
        <h2 className="mb-4 font-serif text-xl font-bold">最近评论</h2>
        {recentComments.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            暂无评论
          </p>
        ) : (
          <ul className="space-y-3">
            {recentComments.map((c) => (
              <li
                key={c.id}
                className="rounded-lg border border-gray-200 p-3 dark:border-gray-800"
              >
                <Link
                  to={`/posts/${c.post.slug}`}
                  className="text-sm font-medium hover:text-accent-600 dark:hover:text-accent-400"
                >
                  {c.post.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
                  {c.content}
                </p>
                <div className="mt-1 text-xs text-gray-400">
                  {new Date(c.createdAt).toLocaleString("zh-CN")}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}