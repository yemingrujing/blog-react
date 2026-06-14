import type { Route } from "./+types/sitemap[.]xml";
import { db } from "../lib/db.server";

export async function loader(_: Route.LoaderArgs) {
  const baseUrl = process.env.APP_URL ?? "http://localhost:5173";

  const [posts, categories, tags] = await Promise.all([
    db.post.findMany({
      where: { status: "PUBLISHED" },
      select: { slug: true, updatedAt: true },
    }),
    db.category.findMany({ select: { slug: true } }),
    db.tag.findMany({ select: { slug: true } }),
  ]);

  const staticUrls = [
    { loc: `${baseUrl}/`, priority: "1.0" },
    { loc: `${baseUrl}/posts`, priority: "0.9" },
    { loc: `${baseUrl}/about`, priority: "0.5" },
  ];

  const postUrls = posts.map((p) => ({
    loc: `${baseUrl}/posts/${p.slug}`,
    lastmod: p.updatedAt.toISOString(),
    priority: "0.8",
  }));

  const categoryUrls = categories.map((c) => ({
    loc: `${baseUrl}/categories/${c.slug}`,
    priority: "0.6",
  }));

  const tagUrls = tags.map((t) => ({
    loc: `${baseUrl}/tags/${t.slug}`,
    priority: "0.5",
  }));

  const allUrls = [...staticUrls, ...postUrls, ...categoryUrls, ...tagUrls];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    ${"lastmod" in u ? `<lastmod>${u.lastmod}</lastmod>` : ""}
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}