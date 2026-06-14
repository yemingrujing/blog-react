import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark" | "system";

const THEME_OPTIONS: { value: Theme; icon: string; label: string }[] = [
  { value: "light", icon: "☀️", label: "浅色" },
  { value: "dark", icon: "🌙", label: "深色" },
  { value: "system", icon: "💻", label: "跟随系统" },
];

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem("theme") as Theme | null;
  if (stored && ["light", "dark", "system"].includes(stored)) return stored;
  return (document.documentElement.dataset.defaultTheme as Theme) || "system";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", isDark);
}

/**
 * 主题切换：图标按钮 + 下拉菜单
 * - 当前主题以"高亮 + 主色边框"显示
 * - 点外面自动关闭
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(getInitialTheme());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    applyTheme(theme);
    localStorage.setItem("theme", theme);
  }, [theme, mounted]);

  // 点击外部关闭
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  function select(t: Theme) {
    setTheme(t);
    setOpen(false);
  }

  const current = THEME_OPTIONS.find((o) => o.value === theme) ?? THEME_OPTIONS[2];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="切换主题"
        aria-expanded={open}
        aria-haspopup="menu"
        title={`当前：${current.label}，点击切换`}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors ${
          open
            ? "bg-accent-50 text-accent-700 dark:bg-accent-950 dark:text-accent-300"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        }`}
      >
        <span className="text-base leading-none">{current.icon}</span>
        <span className="hidden text-xs sm:inline">{current.label}</span>
        <span className="text-[10px] opacity-60">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-900"
        >
          {THEME_OPTIONS.map((opt) => {
            const selected = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => select(opt.value)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                  selected
                    ? "bg-accent-50 font-medium text-accent-700 dark:bg-accent-950 dark:text-accent-300"
                    : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800"
                }`}
              >
                <span className="text-base">{opt.icon}</span>
                <span>{opt.label}</span>
                {selected && (
                  <span className="ml-auto text-accent-600 dark:text-accent-400">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}