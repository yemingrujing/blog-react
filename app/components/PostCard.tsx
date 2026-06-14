import { Link } from "react-router";

export interface PostCardData {
  slug: string;
  title: string;
  excerpt: string | null;
  cover: string | null;
  publishedAt: Date | null;
  author: { displayName: string; username: string };
  category: { name: string; slug: string } | null;
  tags: { name: string; slug: string }[];
  viewCount: number;
}

export function PostCard({ post }: { post: PostCardData }) {
  const dateStr = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "未发布";

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition-all hover:-translate-y-1 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900">
      {post.cover && (
        <Link to={`/posts/${post.slug}`} className="block aspect-video overflow-hidden bg-gray-100 dark:bg-gray-800">
          <img
            src={post.cover}
            alt={post.title}
            loading="lazy"
            decoding="async"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </Link>
      )}
      <div className="flex flex-1 flex-col p-5">
        {post.category && (
          <Link
            to={`/categories/${post.category.slug}`}
            className="mb-2 text-xs font-medium uppercase tracking-wide text-accent-600 hover:underline dark:text-accent-400"
          >
            {post.category.name}
          </Link>
        )}
        <h2 className="mb-2 font-serif text-xl font-bold leading-snug">
          <Link
            to={`/posts/${post.slug}`}
            className="text-gray-900 transition-colors hover:text-accent-600 dark:text-gray-100 dark:hover:text-accent-400"
          >
            {post.title}
          </Link>
        </h2>
        {post.excerpt && (
          <p className="mb-4 line-clamp-2 text-sm text-gray-600 dark:text-gray-400">
            {post.excerpt}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-gray-500 dark:text-gray-400">
          <span>
            {post.author.displayName} · {dateStr}
          </span>
          <div className="flex flex-wrap gap-1">
            {post.tags.slice(0, 3).map((tag) => (
              <span
                key={tag.slug}
                className="rounded-full bg-gray-100 px-2 py-0.5 dark:bg-gray-800"
              >
                #{tag.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}