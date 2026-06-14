import { type RouteConfig, index, route, layout, prefix } from "@react-router/dev/routes";

export default [
  // 首页
  index("routes/home.tsx"),

  // 文章
  route("posts", "routes/posts._index.tsx"),
  route("posts/:slug", "routes/posts.$slug.tsx"),

  // 分类 / 标签 / 关于
  route("categories/:slug", "routes/categories.$slug.tsx"),
  route("tags/:slug", "routes/tags.$slug.tsx"),
  route("about", "routes/about.tsx"),

  // 认证
  route("auth/login", "routes/auth.login.tsx"),
  route("auth/register", "routes/auth.register.tsx"),
  route("auth/logout", "routes/auth.logout.tsx"),
  route("auth/forgot-password", "routes/auth.forgot-password.tsx"),
  route("auth/reset-password", "routes/auth.reset-password.tsx"),

  // 个人中心（用 prefix 简化）
  ...prefix("me", [
    index("routes/me._index.tsx"),
    route("bookmarks", "routes/me.bookmarks.tsx"),
    route("settings", "routes/me.settings.tsx"),
  ]),

  // API Resource Routes
  route("api/like", "routes/api.like.tsx"),
  route("api/bookmark", "routes/api.bookmark.tsx"),

  // SEO / 资源路由
  route("rss.xml", "routes/rss[.]xml.tsx"),
  route("sitemap.xml", "routes/sitemap[.]xml.tsx"),
  route("robots.txt", "routes/robots[.]txt.tsx"),
  // .well-known 协议端点
  // Chrome DevTools 自动探测（PWA 调试），返回 204 避免 404 噪音
  route(
    ".well-known/appspecific/com.chrome.devtools.json",
    "routes/.well-known[.]appspecific[.]com[.]chrome[.]devtools[.]json.tsx"
  ),
  // 密码管理器一键改密入口
  route(
    ".well-known/change-password",
    "routes/.well-known[.]change-password.tsx"
  ),

  // 后台（嵌套布局）
  layout("routes/admin/_layout.tsx", [
    ...prefix("admin", [
      index("routes/admin/_index.tsx"),
      route("posts", "routes/admin/posts._index.tsx"),
      route("posts/new", "routes/admin/posts.new.tsx"),
      route("posts/:id/edit", "routes/admin/posts.$id.edit.tsx"),
      route("comments", "routes/admin/comments._index.tsx"),
      route("users", "routes/admin/users._index.tsx"),
      route("users/new", "routes/admin/users.new.tsx"),
      route("users/:id/edit", "routes/admin/users.$id.edit.tsx"),
      route("settings", "routes/admin/settings.tsx"),
      route("appearance", "routes/admin/appearance.tsx"),
    ]),
  ]),
] satisfies RouteConfig;