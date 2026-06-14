import type { Route } from "./+types/tags.$slug";
import { PostCard } from "../components/PostCard";
import { db } from "../lib/db.server";
import { CACHE } from "../lib/cache.server";

export function headers() {
  return CACHE.publicLong;
}

export async function loader({ params }: Route.LoaderArgs) {
  const tag = await db.tag.findUnique({
    where: { slug: params.slug },
  });

  if (!tag) {
    throw new Response("标签不存在", { status: 404 });
  }

  const posts = await db.post.findMany({
    where: {
      status: "PUBLISHED",
      tags: { some: { id: tag.id } },
    },
    orderBy: { publishedAt: "desc" },
    include: {
      author: { select: { displayName: true, username: true } },
      category: { select: { name: true, slug: true } },
      tags: { select: { name: true, slug: true } },
    },
  });

  return { tag, posts };
}

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `#${data?.tag.name} | MyBlog` },
    {
      name: "description",
      content: `标签 ${data?.tag.name} 下的所有文章`,
    },
  ];
}

export default function TagPage({ loaderData }: Route.ComponentProps) {
  const { tag, posts } = loaderData;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <p className="mb-2 text-sm uppercase tracking-wide text-gray-500">
          标签
        </p>
        <h1 className="mb-2 font-serif text-4xl font-bold">#{tag.name}</h1>
        <p className="text-gray-600 dark:text-gray-400">
          共 {posts.length} 篇文章
        </p>
      </header>

      {posts.length === 0 ? (
        <p className="text-gray-500">该标签下暂无文章。</p>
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
    </div>
  );
}