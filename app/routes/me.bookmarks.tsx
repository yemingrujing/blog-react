import { Link } from "react-router";
import type { Route } from "./+types/me.bookmarks";
import { requireUser } from "../lib/auth.server";
import { CACHE } from "../lib/cache.server";
import { db } from "../lib/db.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "我的收藏 | MyBlog" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);

  const bookmarks = await db.bookmark.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      post: {
        select: {
          slug: true,
          title: true,
          excerpt: true,
          publishedAt: true,
          category: { select: { name: true, slug: true } },
          author: { select: { displayName: true } },
        },
      },
    },
  });

  return { bookmarks };
}

export default function MyBookmarks({ loaderData }: Route.ComponentProps) {
  const { bookmarks } = loaderData;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">我的收藏</h1>
        <Link
          to="/me"
          className="text-sm text-gray-500 hover:underline"
        >
          ← 个人中心
        </Link>
      </header>

      {bookmarks.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            还没有收藏任何文章
          </p>
          <Link
            to="/"
            className="mt-3 inline-block text-sm text-accent-600 hover:underline"
          >
            去逛逛 →
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {bookmarks.map((b) => (
            <li
              key={b.id}
              className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
            >
              <Link
                to={`/posts/${b.post.slug}`}
                className="font-serif text-lg font-semibold hover:text-accent-600 dark:hover:text-accent-400"
              >
                {b.post.title}
              </Link>
              {b.post.excerpt && (
                <p className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
                  {b.post.excerpt}
                </p>
              )}
              <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
                {b.post.category && <span>{b.post.category.name}</span>}
                <span>·</span>
                <span>{b.post.author.displayName}</span>
                <span>·</span>
                <span>
                  收藏于{" "}
                  {new Date(b.createdAt).toLocaleDateString("zh-CN")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}