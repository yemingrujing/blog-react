import { NavLink, Outlet } from "react-router";
import type { Route } from "./+types/_layout";
import { requireAdmin } from "../../lib/admin.server";
import { CACHE } from "../../lib/cache.server";

export function headers() {
  return CACHE.private;
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return null;
}

export default function AdminLayout() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)]">
      {/* 侧边栏 */}
      <aside className="hidden w-56 shrink-0 border-r border-gray-200 bg-white p-4 md:block dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-4 font-serif text-lg font-bold">后台</h2>
        <nav className="flex flex-col gap-1 text-sm">
          <AdminLink to="/admin">仪表盘</AdminLink>
          <AdminLink to="/admin/posts">文章管理</AdminLink>
          <AdminLink to="/admin/comments">评论审核</AdminLink>
          <AdminLink to="/admin/users">用户管理</AdminLink>
          <AdminLink to="/admin/settings">站点设置</AdminLink>
          <AdminLink to="/admin/appearance">主题外观</AdminLink>
        </nav>
      </aside>

      {/* 内容 */}
      <main className="flex-1 px-4 py-6 md:px-8">
        <Outlet />
      </main>
    </div>
  );
}

function AdminLink({
  to,
  children,
}: {
  to: string;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/admin"}
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 transition-colors ${
          isActive
            ? "bg-accent-50 font-medium text-accent-600 dark:bg-accent-950 dark:text-accent-400"
            : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        }`
      }
    >
      {children}
    </NavLink>
  );
}