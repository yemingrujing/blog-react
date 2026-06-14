/**
 * Prisma Client 单例 + SQLite 启动期 PRAGMA 优化
 * 对应计划书 §4.4
 *
 * 注意：
 * 1. 用 globalThis 缓存，避免 HMR 时创建多个实例
 * 2. 启动期只跑一次 PRAGMA，不要放到每个请求里
 * 3. SQLite 单连接即可，不要用连接池
 * 4. Prisma 7 改用 driver adapter 模式（@prisma/adapter-better-sqlite3）
 */
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../generated/prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  });
  const client = new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["error"],
  });

  // 启动期 PRAGMA 优化（仅 SQLite）
  // 注意：PRAGMA 不能在 transaction 里执行，必须独立运行
  // WAL: 写并发 + 支持热备份
  // NORMAL: 配合 WAL 提升写入速度
  // foreign_keys: SQLite 默认关闭，必须手动开启
  // busy_timeout: 写入遇锁等 5 秒
  // cache_size: 约 20MB 内存缓存
  if (process.env.DATABASE_URL?.startsWith("file:")) {
    void Promise.all([
      client.$executeRawUnsafe("PRAGMA journal_mode = WAL"),
      client.$executeRawUnsafe("PRAGMA synchronous = NORMAL"),
      client.$executeRawUnsafe("PRAGMA foreign_keys = ON"),
      client.$executeRawUnsafe("PRAGMA busy_timeout = 5000"),
      client.$executeRawUnsafe("PRAGMA cache_size = -20000"),
    ]).catch((err) => {
      console.error("[db.server] PRAGMA 初始化失败:", err);
    });
  }

  return client;
}

export const db: PrismaClient =
  globalThis.__prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = db;
}