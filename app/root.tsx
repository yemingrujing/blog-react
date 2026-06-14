import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import { Header } from "./components/Header";
import { RouteProgress } from "./components/RouteProgress";
import { getCurrentUser } from "./lib/auth.server";
import { getSiteSettings } from "./lib/siteSettings.server";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&family=JetBrains+Mono:wght@400;500&display=swap",
  },
  // 告诉浏览器"改密"入口在哪，密码管理器自动发现
  { rel: "change-password", href: "/.well-known/change-password" },
];

/**
 * 生成 accent 颜色 CSS 变量覆盖（仅在非 blue 时注入）
 * Tailwind v4 的 --color-accent-* 由 app.css 定义为 blue
 * 这里用 OKLCH 重新定义，覆盖默认值
 */
const ACCENT_PRESETS: Record<string, string> = {
  blue: "", // 默认值，无需覆盖
  green: `
    --color-accent-50: oklch(0.979 0.021 142);
    --color-accent-100: oklch(0.948 0.043 142);
    --color-accent-400: oklch(0.749 0.157 145);
    --color-accent-500: oklch(0.654 0.171 144);
    --color-accent-600: oklch(0.57 0.169 144);
    --color-accent-700: oklch(0.486 0.152 145);
    --color-accent-900: oklch(0.367 0.092 145);
  `,
  purple: `
    --color-accent-50: oklch(0.977 0.014 308);
    --color-accent-100: oklch(0.943 0.034 308);
    --color-accent-400: oklch(0.72 0.183 304);
    --color-accent-500: oklch(0.637 0.265 303);
    --color-accent-600: oklch(0.558 0.288 302);
    --color-accent-700: oklch(0.488 0.281 302);
    --color-accent-900: oklch(0.381 0.176 304);
  `,
  orange: `
    --color-accent-50: oklch(0.98 0.016 73);
    --color-accent-100: oklch(0.954 0.038 75);
    --color-accent-400: oklch(0.749 0.16 50);
    --color-accent-500: oklch(0.681 0.194 43);
    --color-accent-600: oklch(0.612 0.218 38);
    --color-accent-700: oklch(0.539 0.204 36);
    --color-accent-900: oklch(0.408 0.123 38);
  `,
  rose: `
    --color-accent-50: oklch(0.969 0.015 12);
    --color-accent-100: oklch(0.941 0.033 12);
    --color-accent-400: oklch(0.717 0.197 10);
    --color-accent-500: oklch(0.645 0.246 16);
    --color-accent-600: oklch(0.595 0.281 17);
    --color-accent-700: oklch(0.523 0.272 17);
    --color-accent-900: oklch(0.41 0.159 10);
  `,
};

// 防闪烁：根据 data-default-theme + localStorage 设置 dark class
const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('theme');
    var t = stored || document.documentElement.dataset.defaultTheme || 'system';
    var isDark = t === 'dark' ||
      (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export async function loader({ request }: Route.LoaderArgs) {
  const [user, settings] = await Promise.all([
    getCurrentUser(request),
    getSiteSettings(),
  ]);
  return { user, settings };
}

export function Layout({ children }: { children: React.ReactNode }) {
  // 从 root loader 读取 defaultTheme，避免 FOUC
  const data = useLoaderData() as { settings?: { defaultTheme?: string } } | undefined;
  const defaultTheme = data?.settings?.defaultTheme ?? "system";
  return (
    <html lang="zh-CN" data-default-theme={defaultTheme}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Meta />
        <Links />
      </head>
      <body className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100 antialiased">
        <a href="#main-content" className="skip-to-content">
          跳到主要内容
        </a>
        <RouteProgress />
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const settings = loaderData?.settings;
  const accentCss = settings
    ? ACCENT_PRESETS[settings.accentColor] ?? ""
    : "";

  // 默认主题：light/dark 强制设置 dark class
  const forceDarkClass = settings?.defaultTheme === "dark";

  return (
    <>
      {accentCss && (
        <style
          dangerouslySetInnerHTML={{
            __html: `:root{${accentCss.replace(/\n\s*/g, " ")}}`,
          }}
        />
      )}
      {forceDarkClass && (
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(!localStorage.getItem('theme'))document.documentElement.classList.add('dark')",
          }}
        />
      )}
      <div className="flex min-h-screen flex-col">
        <Header
          user={loaderData?.user ?? null}
          siteName={settings?.siteName ?? "MyBlog"}
        />
        <main id="main-content" className="flex-1">
          <Outlet />
        </main>
        <Footer siteName={settings?.siteName ?? "MyBlog"} />
      </div>
    </>
  );
}

function Footer({ siteName }: { siteName: string }) {
  return (
    <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
      <div className="mx-auto max-w-5xl px-4">
        © {new Date().getFullYear()} {siteName} · Built with React Router v7
      </div>
    </footer>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "出错了";
  let message = "发生了未知错误。";
  let emoji = "😵";
  let stack: string | undefined;
  let status = 500;

  if (isRouteErrorResponse(error)) {
    status = error.status;
    if (error.status === 404) {
      title = "页面不存在";
      message = "你访问的页面可能已被删除或从未存在过。";
      emoji = "🔍";
    } else if (error.status === 403) {
      title = "权限不足";
      message = "你没有访问这个资源的权限。";
      emoji = "🔒";
    } else {
      title = `错误 ${error.status}`;
      message = error.statusText || message;
      emoji = "⚠️";
    }
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    message = error.message;
    stack = error.stack;
  }

  if (status === 404) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="mb-6 text-7xl">{emoji}</div>
        <h1 className="mb-3 font-serif text-5xl font-bold">{title}</h1>
        <p className="mb-8 text-lg text-gray-600 dark:text-gray-400">
          {message}
        </p>
        <div className="flex gap-3">
          <Link
            to="/"
            className="rounded-lg bg-accent-600 px-5 py-2 font-medium text-white hover:bg-accent-700"
          >
            🏠 回到首页
          </Link>
          <Link
            to="/posts"
            className="rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            📚 浏览归档
          </Link>
        </div>
      </main>
    );
  }

  // 5xx 服务器错误：带"复制错误信息"按钮
  const errorId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now()).slice(-8);

  return (
    <main className="container mx-auto max-w-2xl px-4 py-16">
      <div className="mb-6 text-7xl">{emoji}</div>
      <h1 className="mb-2 font-serif text-3xl font-bold">{title}</h1>
      <p className="mb-4 text-gray-600 dark:text-gray-400">{message}</p>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        错误 ID：<code className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs dark:bg-gray-800">{errorId}</code>
        （报告问题时附上可帮我们快速定位）
      </p>
      {stack && (
        <details className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
          <summary className="cursor-pointer text-sm text-gray-500">技术细节</summary>
          <pre className="mt-2 w-full overflow-x-auto text-xs">
            <code>{stack}</code>
          </pre>
        </details>
      )}
      <div className="mt-6 flex gap-3">
        <Link
          to="/"
          className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white hover:bg-accent-700"
        >
          返回首页
        </Link>
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              window.history.back();
            }
          }}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          ← 返回上页
        </button>
      </div>
    </main>
  );
}