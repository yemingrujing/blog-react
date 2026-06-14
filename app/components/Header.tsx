import { useState } from "react";
import { Link, NavLink } from "react-router";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  user: {
    id: string;
    username: string;
    displayName: string;
    role: string;
    avatar: string | null;
  } | null;
  siteName: string;
}

export function Header({ user, siteName }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-950/80">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link
          to="/"
          className="font-serif text-xl font-bold tracking-tight"
          onClick={() => setOpen(false)}
        >
          {siteName}
        </Link>

        {/* 桌面导航 */}
        <nav className="hidden items-center gap-1 text-sm md:flex">
          <NavItem to="/">首页</NavItem>
          <NavItem to="/posts">归档</NavItem>
          <NavItem to="/about">关于</NavItem>
          {isAdmin && <NavItem to="/admin">后台</NavItem>}
          <ThemeToggle />
          {user ? (
            <div className="ml-2 flex items-center gap-2 border-l border-gray-200 pl-2 dark:border-gray-800">
              <Link
                to="/me"
                className="flex items-center gap-2 rounded-full bg-accent-100 px-1.5 py-1 font-medium text-accent-700 hover:bg-accent-200 dark:bg-accent-950 dark:text-accent-300 dark:hover:bg-accent-900"
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-200 text-xs dark:bg-accent-800">
                    {user.displayName[0]?.toUpperCase() ?? "?"}
                  </span>
                )}
                <span className="pr-2">{user.displayName}</span>
              </Link>
              <Link
                to="/auth/logout"
                className="text-xs text-gray-500 hover:underline"
              >
                登出
              </Link>
            </div>
          ) : (
            <Link
              to="/auth/login"
              className="ml-2 rounded-md px-3 py-1.5 text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-950"
            >
              登录
            </Link>
          )}
        </nav>

        {/* 移动端汉堡按钮 */}
        <button
          type="button"
          aria-label={open ? "关闭菜单" : "打开菜单"}
          onClick={() => setOpen((o) => !o)}
          className="rounded-md p-2 text-gray-700 hover:bg-gray-100 md:hidden dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {/* 移动端折叠菜单 */}
      {open && (
        <nav className="border-t border-gray-200 bg-white px-4 py-3 md:hidden dark:border-gray-800 dark:bg-gray-950">
          <div className="flex flex-col gap-1 text-sm">
            <MobileNavItem to="/" onClick={() => setOpen(false)}>
              首页
            </MobileNavItem>
            <MobileNavItem to="/posts" onClick={() => setOpen(false)}>
              归档
            </MobileNavItem>
            <MobileNavItem to="/about" onClick={() => setOpen(false)}>
              关于
            </MobileNavItem>
            {isAdmin && (
              <MobileNavItem to="/admin" onClick={() => setOpen(false)}>
                后台
              </MobileNavItem>
            )}

            <div className="my-2 border-t border-gray-200 dark:border-gray-800" />

            {user ? (
              <>
                <MobileNavItem to="/me" onClick={() => setOpen(false)}>
                  👤 {user.displayName}
                </MobileNavItem>
                <MobileNavItem to="/me/bookmarks" onClick={() => setOpen(false)}>
                  ⭐ 我的收藏
                </MobileNavItem>
                <Link
                  to="/auth/logout"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  登出
                </Link>
              </>
            ) : (
              <MobileNavItem to="/auth/login" onClick={() => setOpen(false)}>
                登录
              </MobileNavItem>
            )}

            <div className="my-2 border-t border-gray-200 dark:border-gray-800" />
            <div className="px-3 py-1">
              <ThemeToggle />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

function NavItem({
  to,
  children,
}: {
  to: string;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      prefetch="intent"
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 transition-colors ${
          isActive
            ? "text-accent-600 dark:text-accent-400"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        }`
      }
    >
      {children}
    </NavLink>
  );
}

function MobileNavItem({
  to,
  onClick,
  children,
}: {
  to: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      prefetch="intent"
      onClick={onClick}
      className={({ isActive }) =>
        `rounded-md px-3 py-2 ${
          isActive
            ? "bg-accent-50 font-medium text-accent-600 dark:bg-accent-950 dark:text-accent-300"
            : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        }`
      }
    >
      {children}
    </NavLink>
  );
}