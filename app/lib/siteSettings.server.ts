/**
 * 站点设置：单行表 SiteSettings
 * 读：getSiteSettings() —— 总是返回有效值（DB 不存在时返回默认值）
 * 写：updateSiteSettings() —— Action 中调用
 */
import { db } from "./db.server";
import { z } from "zod";

export const SiteSettingsSchema = z.object({
  siteName: z.string().min(1, "站点名称必填").max(50),
  siteDescription: z.string().min(1).max(200),
  siteUrl: z.string().url("站点 URL 格式不正确"),
  defaultSeoDesc: z.string().min(1).max(300),
  defaultOgImage: z.string().url().optional().or(z.literal("")),
  postsPerPage: z.coerce.number().int().min(1).max(50),
  defaultTheme: z.enum(["light", "dark", "system"]),
  accentColor: z.enum(["blue", "green", "purple", "orange", "rose"]),
  logoUrl: z.string().url().optional().or(z.literal("")),
});

export type SiteSettings = Omit<
  z.infer<typeof SiteSettingsSchema>,
  "defaultOgImage" | "logoUrl"
> & {
  defaultOgImage: string | null;
  logoUrl: string | null;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "MyBlog",
  siteDescription: "一个用 React Router v7 + Prisma + SQLite 搭建的现代博客",
  siteUrl: "http://localhost:5173",
  defaultSeoDesc: "记录思考、分享技术、留下脚印。",
  defaultOgImage: "",
  postsPerPage: 10,
  defaultTheme: "system",
  accentColor: "blue",
  logoUrl: "",
};

/**
 * 读取站点设置（永不为空）
 * 如果 DB 中没有行，返回 DEFAULT_SETTINGS（不写库，让用户首次保存时建行）
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  const row = await db.siteSettings.findUnique({ where: { id: "default" } });
  if (!row) return { ...DEFAULT_SETTINGS };

  return {
    siteName: row.siteName,
    siteDescription: row.siteDescription,
    siteUrl: row.siteUrl,
    defaultSeoDesc: row.defaultSeoDesc,
    defaultOgImage: row.defaultOgImage ?? "",
    postsPerPage: row.postsPerPage,
    defaultTheme: row.defaultTheme as SiteSettings["defaultTheme"],
    accentColor: row.accentColor as SiteSettings["accentColor"],
    logoUrl: row.logoUrl ?? "",
  };
}

export async function updateSiteSettings(input: SiteSettings) {
  return db.siteSettings.upsert({
    where: { id: "default" },
    update: input,
    create: { id: "default", ...input },
  });
}