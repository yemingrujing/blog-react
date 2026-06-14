import { useState } from "react";

/**
 * Markdown 编辑器：textarea + 预览切换
 * - 受控模式（value/onChange）：用于实时同步到父组件、自动保存
 * - 非受控（defaultValue）：用于新建文章表单
 */
export function Editor({
  name,
  value,
  defaultValue = "",
  onChange,
  rows = 20,
  placeholder = "开始写你的故事...",
}: {
  name: string;
  /** 受控值（与 onChange 一起使用） */
  value?: string;
  /** 非受控初始值（与 value 互斥） */
  defaultValue?: string;
  onChange?: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  const isControlled = value !== undefined && onChange !== undefined;
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;

  function handleChange(v: string) {
    if (isControlled) {
      onChange!(v);
    } else {
      setInternal(v);
    }
  }

  return (
    <div className="rounded-lg border border-gray-300 dark:border-gray-700">
      <div className="flex border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
        <TabButton active={tab === "write"} onClick={() => setTab("write")}>
          ✏️ 编写
        </TabButton>
        <TabButton
          active={tab === "preview"}
          onClick={() => setTab("preview")}
        >
          👁 预览
        </TabButton>
        <div className="ml-auto px-3 py-1.5 text-xs text-gray-500">
          {current.length} 字
        </div>
      </div>

      {tab === "write" ? (
        <textarea
          name={name}
          value={current}
          onChange={(e) => handleChange(e.target.value)}
          rows={rows}
          placeholder={placeholder}
          className="block w-full resize-y bg-white p-4 font-mono text-sm leading-relaxed focus:outline-none dark:bg-gray-950"
        />
      ) : (
        <div className="min-h-[400px] p-4">
          {current.trim() === "" ? (
            <p className="text-gray-400">暂无内容</p>
          ) : (
            <pre className="whitespace-pre-wrap font-mono text-sm">
              {current}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2 text-sm transition-colors ${
        active
          ? "border-b-2 border-accent-500 font-medium text-accent-600 dark:text-accent-400"
          : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      }`}
    >
      {children}
    </button>
  );
}