import type { Route } from "./+types/about";
import { getSiteSettings } from "../lib/siteSettings.server";
import { CACHE } from "../lib/cache.server";

export function headers() {
  return CACHE.publicStatic;
}

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `关于 | ${data.siteName}` },
    {
      name: "description",
      content: `关于 ${data.siteName}：技术栈、目标、联系信息`,
    },
  ];
}

export async function loader(_: Route.LoaderArgs) {
  const settings = await getSiteSettings();
  return { siteName: settings.siteName };
}

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 font-serif text-4xl font-bold">关于 MyBlog</h1>

      <div className="prose prose-gray max-w-none dark:prose-invert">
        <p>
          这是一个用 <strong>React Router v7</strong> +{" "}
          <strong>Prisma</strong> + <strong>SQLite</strong>{" "}
          搭建的现代博客系统，作为 Remix 全栈开发的练手项目。
        </p>

        <h2>技术栈</h2>
        <ul>
          <li>
            <strong>框架</strong>：React Router v7（Remix 继任者，原生 SSR）
          </li>
          <li>
            <strong>UI</strong>：Tailwind CSS v4 + 自定义组件
          </li>
          <li>
            <strong>ORM</strong>：Prisma 7 + Driver Adapter
          </li>
          <li>
            <strong>数据库</strong>：SQLite 3（WAL 模式）
          </li>
          <li>
            <strong>认证</strong>：Cookie Session + bcryptjs
          </li>
          <li>
            <strong>Markdown</strong>：marked + Shiki 代码高亮
          </li>
          <li>
            <strong>类型安全</strong>：TypeScript 严格模式
          </li>
        </ul>

        <h2>功能</h2>
        <ul>
          <li>文章发布 / 分类 / 标签 / 归档</li>
          <li>Markdown 编辑 + 实时预览 + 草稿自动保存</li>
          <li>评论系统（含 CSRF 防护）</li>
          <li>点赞 / 收藏</li>
          <li>用户注册 / 登录 / 个人中心</li>
          <li>后台管理（文章 / 评论 / 用户）</li>
          <li>RSS 订阅 / sitemap / robots.txt</li>
          <li>暗色模式（跟随系统或手动切换）</li>
          <li>SEO meta + JSON-LD 结构化数据</li>
        </ul>

        <h2>源码</h2>
        <p>
          完整的开发计划见{" "}
          <a href="/开发计划书.md">开发计划书.md</a>。
        </p>
      </div>
    </article>
  );
}