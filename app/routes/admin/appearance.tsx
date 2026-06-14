import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import type { Route } from "./+types/appearance";
import { CACHE } from "../../lib/cache.server";
import { requireAdmin } from "../../lib/admin.server";
import { requireSameOrigin } from "../../lib/csrf.server";
import {
  getSiteSettings,
  type SiteSettings,
  updateSiteSettings,
} from "../../lib/siteSettings.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "主题外观 | MyBlog Admin" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return { settings: await getSiteSettings() };
}

export async function action({ request }: Route.ActionArgs) {
  await requireSameOrigin(request);
  await requireAdmin(request);

  const formData = await request.formData();
  const raw = Object.fromEntries(formData);

  // 仅接受允许的字段
  const allowed = ["defaultTheme", "accentColor"] as const;
  const patch: Partial<SiteSettings> = {};
  for (const key of allowed) {
    const v = raw[key];
    if (typeof v === "string" && v.length > 0) {
      // 类型安全转换
      (patch as any)[key] = v;
    }
  }

  // 合并更新
  const current = await getSiteSettings();
  await updateSiteSettings({ ...current, ...patch });
  return { ok: true, savedAt: Date.now() };
}

const ACCENT_PRESETS = [
  {
    name: "blue",
    label: "海蓝",
    ring: "ring-accent-500",
    swatch: "bg-accent-500",
    button: "bg-accent-600 hover:bg-accent-700",
    text: "text-accent-600 dark:text-accent-400",
  },
  {
    name: "green",
    label: "森林",
    ring: "ring-green-500",
    swatch: "bg-green-500",
    button: "bg-green-600 hover:bg-green-700",
    text: "text-green-600 dark:text-green-400",
  },
  {
    name: "purple",
    label: "葡萄",
    ring: "ring-purple-500",
    swatch: "bg-purple-500",
    button: "bg-purple-600 hover:bg-purple-700",
    text: "text-purple-600 dark:text-purple-400",
  },
  {
    name: "orange",
    label: "暖阳",
    ring: "ring-orange-500",
    swatch: "bg-orange-500",
    button: "bg-orange-600 hover:bg-orange-700",
    text: "text-orange-600 dark:text-orange-400",
  },
  {
    name: "rose",
    label: "玫瑰",
    ring: "ring-rose-500",
    swatch: "bg-rose-500",
    button: "bg-rose-600 hover:bg-rose-700",
    text: "text-rose-600 dark:text-rose-400",
  },
] as const;

const THEME_OPTIONS = [
  { value: "light", label: "☀️ 浅色", desc: "始终使用浅色主题" },
  { value: "dark", label: "🌙 深色", desc: "始终使用深色主题" },
  { value: "system", label: "💻 跟随系统", desc: "根据用户系统偏好自动切换" },
] as const;

type AccentName = (typeof ACCENT_PRESETS)[number]["name"];
type ThemeName = (typeof THEME_OPTIONS)[number]["value"];

export default function AdminAppearance({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData;
  const fetcher = useFetcher<typeof action>();

  // 本地预览状态（用户没点保存前就能看到效果）
  const [previewTheme, setPreviewTheme] = useState<ThemeName>(
    settings.defaultTheme as ThemeName
  );
  const [previewAccent, setPreviewAccent] = useState<AccentName>(
    settings.accentColor as AccentName
  );

  // 服务端保存成功后同步预览
  useEffect(() => {
    if (fetcher.data?.ok) {
      setPreviewTheme(settings.defaultTheme as ThemeName);
      setPreviewAccent(settings.accentColor as AccentName);
    }
  }, [fetcher.data, settings]);

  // 提交辅助
  function save(patch: Partial<{ defaultTheme: ThemeName; accentColor: AccentName }>) {
    const fd = new FormData();
    if (patch.defaultTheme) fd.append("defaultTheme", patch.defaultTheme);
    if (patch.accentColor) fd.append("accentColor", patch.accentColor);
    fetcher.submit(fd, { method: "post" });
  }

  const accent = ACCENT_PRESETS.find((a) => a.name === previewAccent) ?? ACCENT_PRESETS[0];
  const status = fetcher.state === "submitting"
    ? "保存中…"
    : fetcher.state === "loading"
      ? "保存中…"
      : fetcher.data?.ok
        ? "✓ 已保存"
        : "";

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-bold">主题外观</h1>
        <div
          className={`text-sm ${
            fetcher.data?.ok
              ? "text-green-600 dark:text-green-400"
              : fetcher.state !== "idle"
                ? "text-amber-600 dark:text-amber-400"
                : "text-gray-400"
          }`}
        >
          {status}
        </div>
      </div>

      {/* ============ 实时预览 ============ */}
      <section className="mb-6 rounded-xl border-2 border-dashed border-gray-300 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">
        <div className="mb-2 text-xs uppercase tracking-wide text-gray-500">
          实时预览
        </div>
        <div
          className={`rounded-lg p-4 ${
            previewTheme === "dark"
              ? "bg-gray-900 text-gray-100"
              : "bg-white text-gray-900"
          }`}
        >
          <div className="mb-2 flex items-center gap-3">
            <div
              className={`h-3 w-3 rounded-full ${accent.swatch}`}
            />
            <span className="font-serif text-lg font-bold">
              {previewTheme === "dark" ? "🌙 深色" : "☀️ 浅色"} · {accent.label}
            </span>
          </div>
          <p className="mb-3 text-sm opacity-80">
            这是一段示例文本，<a className={`underline ${accent.text}`}>链接</a>{" "}
            会用所选主色显示。
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className={`rounded-md px-3 py-1 text-sm text-white ${accent.button}`}
            >
              主按钮
            </button>
            <button
              type="button"
              className={`rounded-md border border-current px-3 py-1 text-sm ${accent.text}`}
            >
              次按钮
            </button>
          </div>
        </div>
      </section>

      {/* ============ 默认主题 ============ */}
      <section className="mb-6">
        <h2 className="mb-3 font-serif text-lg font-bold text-gray-700 dark:text-gray-300">
          默认主题
        </h2>
        <div className="space-y-2 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          {THEME_OPTIONS.map((opt) => {
            const selected = previewTheme === opt.value;
            return (
              <button
                type="button"
                key={opt.value}
                onClick={() => {
                  setPreviewTheme(opt.value);
                  save({ defaultTheme: opt.value });
                }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-md border p-2 text-left transition-colors ${
                  selected
                    ? `${accent.ring} ring-2 border-transparent`
                    : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                    selected
                      ? `${accent.swatch} border-transparent`
                      : "border-gray-300"
                  }`}
                >
                  {selected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
                <div>
                  <div className="font-medium">{opt.label}</div>
                  <div className="text-xs text-gray-500">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ============ 主题主色 ============ */}
      <section className="mb-6">
        <h2 className="mb-3 font-serif text-lg font-bold text-gray-700 dark:text-gray-300">
          主题主色
        </h2>
        <div className="grid grid-cols-5 gap-3 rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          {ACCENT_PRESETS.map((preset) => {
            const selected = previewAccent === preset.name;
            return (
              <button
                type="button"
                key={preset.name}
                onClick={() => {
                  setPreviewAccent(preset.name);
                  save({ accentColor: preset.name });
                }}
                className="flex cursor-pointer flex-col items-center gap-2"
              >
                <div
                  className={`h-12 w-12 rounded-full ${preset.swatch} ring-2 ring-offset-2 transition-all ${
                    selected ? `${preset.ring}` : "ring-transparent"
                  }`}
                />
                <span className="text-xs">{preset.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-gray-500">
          主题主色会应用到顶部导航高亮、链接、按钮等元素。
        </p>
      </section>
    </div>
  );
}