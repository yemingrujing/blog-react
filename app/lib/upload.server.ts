/**
 * 文件上传工具
 * 用途：用户头像
 * 存储：public/uploads/avatars/{userId}-{timestamp}.{ext}
 * 限制：≤ 2MB，仅 jpg/png/gif/webp
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const UPLOAD_DIR = join(process.cwd(), "public", "uploads", "avatars");
const PUBLIC_PREFIX = "/uploads/avatars";
const MAX_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

export interface UploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * 保存上传的头像文件
 * - 校验大小、类型
 * - 生成不冲突的文件名
 * - 返回可在浏览器中访问的 URL
 */
export async function saveAvatar(
  file: File,
  userId: string
): Promise<UploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    return { ok: false, error: "仅支持 jpg/png/gif/webp 格式" };
  }
  if (file.size > MAX_SIZE) {
    return { ok: false, error: "文件不能超过 2MB" };
  }
  if (file.size === 0) {
    return { ok: false, error: "文件为空" };
  }

  const ext = EXT_MAP[file.type];
  const filename = `${userId}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  const filepath = join(UPLOAD_DIR, filename);

  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);
    return { ok: true, url: `${PUBLIC_PREFIX}/${filename}` };
  } catch (err) {
    console.error("[upload] 保存头像失败:", err);
    return { ok: false, error: "保存失败" };
  }
}

/**
 * 从已保存的 URL 推断文件路径，用于清理旧头像
 */
export function getAvatarPath(url: string | null): string | null {
  if (!url || !url.startsWith(PUBLIC_PREFIX)) return null;
  const filename = url.replace(`${PUBLIC_PREFIX}/`, "");
  return join(UPLOAD_DIR, filename);
}