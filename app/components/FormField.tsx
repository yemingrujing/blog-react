import type { InputHTMLAttributes } from "react";

/**
 * 表单字段：label + input + 可选 hint / error
 * 其余标准 input 属性（required / pattern / minLength / defaultValue 等）
 * 通过 ...inputProps 透传。
 */
type FormFieldProps = {
  label: string;
  name: string;
  error?: string;
  hint?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name">;

export function FormField({
  label,
  name,
  error,
  hint,
  ...inputProps
}: FormFieldProps) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        name={name}
        {...inputProps}
        className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
      />
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
