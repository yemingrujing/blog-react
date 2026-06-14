import { Link } from "react-router";
import type { Route } from "./+types/posts._index";
import { db } from "../lib/db.server";
import { getSiteSettings } from "../lib/siteSettings.server";
import { CACHE } from "../lib/cache.server";

export function headers() {
  return CACHE.publicLong;
}

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `归档 | ${data.siteName}` },
    { name: "description", content: "所有文章按时间归档" },
  ];
}

export async function loader(_: Route.LoaderArgs) {
  const [settings, posts] = await Promise.all([
    getSiteSettings(),
    db.post.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      select: {
        slug: true,
        title: true,
        excerpt: true,
        publishedAt: true,
        author: { select: { displayName: true } },
        category: { select: { name: true, slug: true } },
        tags: { select: { name: true, slug: true } },
      },
    }),
  ]);

  // 按年分组
  const grouped: Record<string, typeof posts> = {};
  for (const p of posts) {
    const year = p.publishedAt
      ? new Date(p.publishedAt).getFullYear().toString()
      : "未发布";
    if (!grouped[year]) grouped[year] = [];
    grouped[year].push(p);
  }

  return { grouped, siteName: settings.siteName };
}

export default function ArchivePage({ loaderData }: Route.ComponentProps) {
  const { grouped } = loaderData;
  const years = Object.keys(grouped).sort((a, b) =>
    a === "未发布" ? 1 : b === "未发布" ? -1 : Number(b) - Number(a)
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 font-serif text-4xl font-bold">归档</h1>
      <p className="mb-8 text-gray-600 dark:text-gray-400">
        共 {Object.values(grouped).flat().length} 篇文章
      </p>

      {years.length === 0 ? (
        <p className="text-gray-500">暂无文章。</p>
      ) : (
        <div className="space-y-10">
          {years.map((year) => (
            <section key={year}>
              <h2 className="mb-4 font-serif text-2xl font-bold">{year}</h2>
              <ul className="space-y-3">
                {grouped[year].map((post) => (
                  <li
                    key={post.slug}
                    className="flex items-baseline gap-4 border-b border-gray-100 pb-3 dark:border-gray-800"
                  >
                    <time className="w-20 shrink-0 font-mono text-xs text-gray-500">
                      {post.publishedAt
                        ? new Date(post.publishedAt).toLocaleDateString(
                            "zh-CN",
                            { month: "2-digit", day: "2-digit" }
                          )
                        : "—"}
                    </time>
                    <Link
                      to={`/posts/${post.slug}`}
                      className="flex-1 font-serif text-lg hover:text-accent-600 dark:hover:text-accent-400"
                    >
                      {post.title}
                    </Link>
                    {post.category && (
                      <Link
                        to={`/categories/${post.category.slug}`}
                        className="hidden text-xs text-gray-500 hover:text-accent-600 sm:inline dark:text-gray-400"
                      >
                        {post.category.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}