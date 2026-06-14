/**
 * SSR Cache-Control 策略
 *
 * | 路由类型 | max-age | s-maxage | 适用 |
 * |---------|---------|----------|------|
 * | publicShort | 10s | 60s | 文章详情/列表（内容偶尔更新）|
 * | publicLong | 60s | 300s | 归档/分类/标签页 |
 * | publicStatic | 1h | 1d | 关于页（几乎不变）|
 * | apiResource | 60s | 300s | RSS / sitemap |
 * | private | 0 | 0 | /me /admin /auth /api（永不缓存）|
 *
 * s-maxage 用于 CDN 边缘节点；max-age 用于浏览器。
 * 两者都设可让 Cloudflare/CloudFront 在边缘缓存，减少源站压力。
 */
export const CACHE = {
  publicShort: {
    "Cache-Control": "public, max-age=10, s-maxage=60",
  },
  publicLong: {
    "Cache-Control": "public, max-age=60, s-maxage=300",
  },
  publicStatic: {
    "Cache-Control": "public, max-age=300, s-maxage=86400",
  },
  apiResource: {
    "Cache-Control": "public, max-age=60, s-maxage=300",
  },
  private: {
    "Cache-Control":
      "private, no-cache, no-store, must-revalidate, max-age=0",
  },
} as const;
