import { Form, useActionData } from "react-router";
import type { Route } from "./+types/settings";
import { Section } from "../../components/Section";
import { CACHE } from "../../lib/cache.server";
import { requireAdmin } from "../../lib/admin.server";
import { requireSameOrigin } from "../../lib/csrf.server";
import {
  getSiteSettings,
  SiteSettingsSchema,
  type SiteSettings,
  updateSiteSettings,
} from "../../lib/siteSettings.server";

export function headers() {
  return CACHE.private;
}

export function meta(_: Route.MetaArgs) {
  return [{ title: "站点设置 | MyBlog Admin" }];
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

  const result = SiteSettingsSchema.safeParse(raw);
  if (!result.success) {
    const errors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      errors[issue.path[0] as string] = issue.message;
    }
    return { errors, values: raw };
  }

  // 规范化空字符串为 null
  const cleaned: SiteSettings = {
    ...result.data,
    defaultOgImage: result.data.defaultOgImage || null,
    logoUrl: result.data.logoUrl || null,
  };
  await updateSiteSettings(cleaned);
  return { ok: true, savedAt: new Date().toISOString() };
}

export default function AdminSettings({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData;
  const actionData = useActionData<typeof action>();
  const errors = actionData?.errors ?? {};
  const values = (actionData?.values ?? settings) as Record<string, string>;

  return (
    <div className="max-w-2xl">
      <h1 className="mb-6 font-serif text-3xl font-bold">站点设置</h1>

      {actionData?.ok && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300">
          ✓ 已保存
        </div>
      )}

      <Form method="post" className="space-y-6">
        <Section title="基础信息" gap="space-y-4">
          <Field
            label="站点名称"
            name="siteName"
            defaultValue={values.siteName}
            error={errors.siteName}
            required
          />
          <Field
            label="站点描述"
            name="siteDescription"
            defaultValue={values.siteDescription}
            error={errors.siteDescription}
            required
            textarea
          />
          <Field
            label="站点 URL"
            name="siteUrl"
            type="url"
            defaultValue={values.siteUrl}
            error={errors.siteUrl}
            required
            hint="完整 URL，含协议，如 https://blog.example.com"
          />
          <Field
            label="Logo URL"
            name="logoUrl"
            type="url"
            defaultValue={values.logoUrl}
            error={errors.logoUrl}
            placeholder="留空则不显示"
          />
        </Section>

        <Section title="SEO 默认值" gap="space-y-4">
          <Field
            label="默认 SEO 描述"
            name="defaultSeoDesc"
            defaultValue={values.defaultSeoDesc}
            error={errors.defaultSeoDesc}
            required
            textarea
            hint="未单独填写 description 的页面会使用此值"
          />
          <Field
            label="默认 OG 图片 URL"
            name="defaultOgImage"
            type="url"
            defaultValue={values.defaultOgImage}
            error={errors.defaultOgImage}
            placeholder="https://..."
            hint="社交分享时默认展示的图片（1200x630）"
          />
        </Section>

        <Section title="内容" gap="space-y-4">
          <Field
            label="每页文章数"
            name="postsPerPage"
            type="number"
            min="1"
            max="50"
            defaultValue={String(values.postsPerPage)}
            error={errors.postsPerPage}
            required
          />
        </Section>

        <div className="flex gap-3">
          <button
            type="submit"
            className="rounded-lg bg-accent-600 px-6 py-2 font-medium text-white hover:bg-accent-700"
          >
            保存设置
          </button>
        </div>
      </Form>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  error,
  required,
  textarea,
  hint,
  placeholder,
  min,
  max,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  error?: string;
  required?: boolean;
  textarea?: boolean;
  hint?: string;
  placeholder?: string;
  min?: string;
  max?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      {textarea ? (
        <textarea
          name={name}
          required={required}
          defaultValue={defaultValue}
          placeholder={placeholder}
          rows={2}
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800"
        />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue}
          placeholder={placeholder}
          min={min}
          max={max}
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800"
        />
      )}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}