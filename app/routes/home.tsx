import type { Route } from "./+types/home";
import { PostCard } from "../components/PostCard";
import { db } from "../lib/db.server";
import { getSiteSettings } from "../lib/siteSettings.server";
import { CACHE } from "../lib/cache.server";

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `${data.siteName} — 首页` },
    { name: "description", content: "记录思考、分享技术、留下脚印。" },
  ];
}

export function headers() {
  return CACHE.publicShort;
}

export async function loader(_: Route.LoaderArgs) {
  const settings = await getSiteSettings();
  const posts = await db.post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: settings.postsPerPage,
    include: {
      author: { select: { displayName: true, username: true } },
      category: { select: { name: true, slug: true } },
      tags: { select: { name: true, slug: true } },
    },
  });

  return { posts, siteName: settings.siteName };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { posts, siteName } = loaderData;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      {/* Hero */}
      <section className="mb-12 text-center">
        <h1 className="mb-3 font-serif text-4xl font-bold tracking-tight md:text-5xl">
          欢迎来到 {siteName}
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          记录思考、分享技术、留下脚印。
        </p>
      </section>

      {/* 文章列表 */}
      <section>
        <h2 className="mb-6 font-serif text-2xl font-bold">最新文章</h2>
        {posts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={{
                  slug: post.slug,
                  title: post.title,
                  excerpt: post.excerpt,
                  cover: post.cover,
                  publishedAt: post.publishedAt,
                  author: post.author,
                  category: post.category,
                  tags: post.tags,
                  viewCount: post.viewCount,
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border-2 border-dashed border-gray-300 bg-white p-12 text-center dark:border-gray-700 dark:bg-gray-900">
      <div className="mb-2 text-4xl">📝</div>
      <h3 className="mb-2 font-serif text-xl font-semibold">还没有文章</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        运行 <code className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs dark:bg-gray-800">npx prisma db seed</code>{" "}
        来创建一些示例文章。
      </p>
    </div>
  );
}