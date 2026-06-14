/**
 * 种子数据脚本
 * 运行：npm run db:seed
 *
 * 创建 1 个作者 + 2 个分类 + 4 个标签 + 3 篇文章
 */
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL!,
});
const db = new PrismaClient({ adapter });

const ADMIN_PASSWORD = "admin123";

async function main() {
  console.log("🌱 开始种子数据...");

  // 清理（按依赖顺序）
  await db.bookmark.deleteMany();
  await db.like.deleteMany();
  await db.comment.deleteMany();
  await db.post.deleteMany();
  await db.tag.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();

  // 1. 用户
  const author = await db.user.create({
    data: {
      email: "admin@myblog.local",
      username: "admin",
      displayName: "博客管理员",
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      bio: "这是博客的种子用户，正式密码请通过注册流程设置。",
      role: "ADMIN",
    },
  });
  console.log(`✓ 创建用户: ${author.username} (密码: ${ADMIN_PASSWORD})`);

  // 2. 分类
  const catTech = await db.category.create({
    data: { name: "技术", slug: "tech" },
  });
  const catLife = await db.category.create({
    data: { name: "生活", slug: "life" },
  });
  console.log("✓ 创建分类: tech, life");

  // 3. 标签
  const tagRemix = await db.tag.create({ data: { name: "React Router", slug: "react-router" } });
  const tagPrisma = await db.tag.create({ data: { name: "Prisma", slug: "prisma" } });
  const tagSqlite = await db.tag.create({ data: { name: "SQLite", slug: "sqlite" } });
  const tagTs = await db.tag.create({ data: { name: "TypeScript", slug: "typescript" } });
  console.log("✓ 创建标签: react-router, prisma, sqlite, typescript");

  // 4. 文章
  const posts = [
    {
      slug: "hello-remix-v7",
      title: "你好，React Router v7！",
      excerpt:
        "React Router v7 是 Remix v2 的进化版本，原生 SSR、嵌套路由、类型安全路由加载。本文记录我从 Remix v2 迁移到 React Router v7 的全过程。",
      content: "# 你好，React Router v7\n\n内容占位。",
      contentHtml: "<h1>你好，React Router v7</h1><p>内容占位。</p>",
      categoryId: catTech.id,
      tags: [tagRemix, tagTs],
    },
    {
      slug: "sqlite-vs-postgres",
      title: "为什么这个博客选择 SQLite",
      excerpt:
        "SQLite 适合读多写少的中小型博客场景。本文从性能、运维、迁移成本三个维度分析选型理由。",
      content: "# 为什么选择 SQLite\n\n内容占位。",
      contentHtml: "<h1>为什么选择 SQLite</h1><p>内容占位。</p>",
      categoryId: catTech.id,
      tags: [tagSqlite, tagPrisma],
    },
    {
      slug: "first-week-summary",
      title: "Phase 1 收官：从 0 到首页渲染",
      excerpt:
        "博客系统的第一个里程碑：跑通\"Hello World + 一篇文章从 DB 渲染到页面\"。记录开发过程、踩过的坑、接下来的计划。",
      content: "# Phase 1 收官\n\n内容占位。",
      contentHtml: "<h1>Phase 1 收官</h1><p>内容占位。</p>",
      categoryId: catLife.id,
      tags: [tagRemix, tagPrisma, tagTs],
    },
  ];

  for (const p of posts) {
    const { tags, ...postData } = p;
    await db.post.create({
      data: {
        ...postData,
        authorId: author.id,
        status: "PUBLISHED",
        publishedAt: new Date(),
        viewCount: Math.floor(Math.random() * 100),
        tags: { connect: tags.map((t) => ({ id: t.id })) },
      },
    });
  }
  console.log(`✓ 创建 ${posts.length} 篇文章`);

  // 5. 站点设置（单行）
  await db.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });
  console.log("✓ 初始化站点设置");

  console.log("🎉 种子数据完成！");
}

main()
  .catch((e) => {
    console.error("❌ 种子失败:", e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });