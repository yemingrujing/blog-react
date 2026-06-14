import type { Route } from "./+types/robots[.]txt";

export async function loader(_: Route.LoaderArgs) {
  const baseUrl = process.env.APP_URL ?? "http://localhost:5173";
  const isProd = process.env.NODE_ENV === "production";

  const body = isProd
    ? `# MyBlog robots.txt
User-agent: *
Allow: /
Disallow: /admin
Disallow: /me
Disallow: /api/
Disallow: /auth/

Sitemap: ${baseUrl}/sitemap.xml
`
    : `# Preview/dev: 禁止所有爬虫
User-agent: *
Disallow: /
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}