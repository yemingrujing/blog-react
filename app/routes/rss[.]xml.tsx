import type { Route } from "./+types/rss[.]xml";
import { db } from "../lib/db.server";

export async function loader(_: Route.LoaderArgs) {
  const posts = await db.post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take: 20,
    select: {
      slug: true,
      title: true,
      excerpt: true,
      publishedAt: true,
      author: { select: { displayName: true } },
    },
  });

  const baseUrl = process.env.APP_URL ?? "http://localhost:5173";

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>MyBlog</title>
    <link>${baseUrl}</link>
    <description>一个用 React Router v7 + Prisma + SQLite 搭建的现代博客</description>
    <language>zh-CN</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${posts
      .map(
        (p) => `
    <item>
      <title><![CDATA[${p.title}]]></title>
      <link>${baseUrl}/posts/${p.slug}</link>
      <guid isPermaLink="true">${baseUrl}/posts/${p.slug}</guid>
      <pubDate>${p.publishedAt?.toUTCString() ?? new Date().toUTCString()}</pubDate>
      <author>${p.author.displayName}</author>
      <description><![CDATA[${p.excerpt ?? ""}]]></description>
    </item>`
      )
      .join("")}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}