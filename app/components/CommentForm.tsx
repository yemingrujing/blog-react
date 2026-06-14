import { useEffect, useRef, useState } from "react";
import { Link, useFetcher } from "react-router";

/**
 * 评论表单
 * - 已登录：显示 Markdown 编辑器（编辑 / 预览切换）
 * - 未登录：显示登录引导
 *
 * Markdown 语法提示：
 *   **粗体**  *斜体*  [链接](url)  `代码`  > 引用  - 列表  ```代码块```
 */
export function CommentForm({
  postId,
  loggedIn,
  error,
  placeholder = "说点什么…支持 Markdown 格式",
  autoFocus = true,
  action,
  intent = "createComment",
  parentId,
  onSent,
}: {
  postId: string;
  loggedIn: boolean;
  error?: string;
  placeholder?: string;
  autoFocus?: boolean;
  /** 自定义 form action（默认提交到当前路由） */
  action?: string;
  /** 自定义 intent（默认 createComment，回复时也是 createComment） */
  intent?: string;
  /** 回复时填 parentId */
  parentId?: string;
  /** 提交成功回调（用于关闭回复表单） */
  onSent?: () => void;
}) {
  const fetcher = useFetcher();
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [value, setValue] = useState("");

  // 提交成功后清空
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.ok) {
      setValue("");
      formRef.current?.reset();
      onSent?.();
    }
  }, [fetcher.state, fetcher.data, onSent]);

  // 提交中显示 spinner
  const submitting = fetcher.state !== "idle";

  // Cmd/Ctrl+Enter 提交
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    ta.addEventListener("keydown", handler);
    return () => ta.removeEventListener("keydown", handler);
  }, []);

  if (!loggedIn) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center dark:border-gray-800 dark:bg-gray-900">
        <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
          登录后即可参与评论
        </p>
        <Link
          to={`/auth/login?next=${encodeURIComponent(`/posts/${postId}`)}`}
          className="inline-block rounded-lg bg-accent-600 px-4 py-2 text-sm font-medium text-white hover:bg-accent-700"
        >
          登录
        </Link>
      </div>
    );
  }

  return (
    <fetcher.Form
      ref={formRef}
      method="post"
      action={action}
      className="space-y-2"
    >
      <input type="hidden" name="_intent" value={intent} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      {/* 标签栏：编辑 / 预览 */}
      <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-gray-300 bg-gray-50 px-2 dark:border-gray-700 dark:bg-gray-900">
        <div className="flex">
          <TabButton
            active={tab === "write"}
            onClick={() => setTab("write")}
          >
            ✏️ 编写
          </TabButton>
          <TabButton
            active={tab === "preview"}
            onClick={() => setTab("preview")}
            disabled={value.trim() === ""}
          >
            👁 预览
          </TabButton>
        </div>
        <MarkdownHint />
      </div>

      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          name="content"
          required
          minLength={2}
          maxLength={1000}
          rows={4}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="block w-full resize-y rounded-b-lg border border-gray-300 bg-white p-3 font-mono text-sm leading-relaxed focus:border-accent-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900"
        />
      ) : (
        <div className="min-h-[100px] rounded-b-lg border border-gray-300 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
          {value.trim() === "" ? (
            <p className="text-sm text-gray-400">暂无内容</p>
          ) : (
            <MarkdownPreview md={value} />
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500">✗ {error}</p>}

      <div className="flex items-center justify-between pt-1">
        <p className="text-xs text-gray-500">
          <kbd className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] dark:border-gray-700 dark:bg-gray-800">
            {navigator.platform.includes("Mac") ? "⌘" : "Ctrl"} + ↵
          </kbd>{" "}
          快速发布 ·{" "}
          <span className="text-gray-400">{value.length} / 1000</span>
        </p>
        <button
          type="submit"
          disabled={submitting || value.trim().length < 2}
          className="rounded-lg bg-accent-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-700 disabled:opacity-50"
        >
          {submitting ? "发布中…" : "发布评论"}
        </button>
      </div>
    </fetcher.Form>
  );
}

function TabButton({
  active,
  onClick,
  disabled,
  children,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 text-sm transition-colors disabled:opacity-40 ${
        active
          ? "border-b-2 border-accent-500 font-medium text-accent-600 dark:text-accent-400"
          : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      }`}
    >
      {children}
    </button>
  );
}

function MarkdownHint() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        title="Markdown 语法提示"
      >
        ?
      </button>
      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
            aria-label="关闭提示"
          />
          <div className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-gray-200 bg-white p-3 text-xs shadow-lg dark:border-gray-700 dark:bg-gray-900">
            <p className="mb-1 font-medium text-gray-700 dark:text-gray-300">
              Markdown 语法
            </p>
            <ul className="space-y-0.5 text-gray-600 dark:text-gray-400">
              <li>
                <code className="font-mono">**粗体**</code> →{" "}
                <strong>粗体</strong>
              </li>
              <li>
                <code className="font-mono">*斜体*</code> → <em>斜体</em>
              </li>
              <li>
                <code className="font-mono">[文字](url)</code> → 链接
              </li>
              <li>
                <code className="font-mono">`代码`</code> → 行内代码
              </li>
              <li>
                <code className="font-mono">&gt; 引用</code> → 引用
              </li>
              <li>
                <code className="font-mono">- 列表</code> → 列表
              </li>
              <li>
                <code className="font-mono">```代码块```</code> → 代码块
              </li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

/** 轻量 Markdown 预览（仅前 6 行 + 简单标记替换） */
function MarkdownPreview({ md }: { md: string }) {
  // 复用 server 端的渲染（SSR 友好）；client 用 isomorphic-dompurify 也可以
  // 这里用 marked 同步编译 + DOMPurify
  // 异步加载以避免 hydration mismatch
  const [html, setHtml] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { marked } = await import("marked");
      const DOMPurify = (await import("isomorphic-dompurify")).default;
      const raw = marked.parse(md, { async: false }) as string;
      const clean = DOMPurify.sanitize(raw, {
        ALLOWED_TAGS: [
          "p", "br", "strong", "em", "code", "pre", "blockquote",
          "ul", "ol", "li", "a", "h1", "h2", "h3", "h4", "h5", "h6",
          "hr",
        ],
        ALLOWED_ATTR: ["href", "title"],
      });
      if (!cancelled) setHtml(clean);
    })();
    return () => {
      cancelled = true;
    };
  }, [md]);

  return (
    <div
      className="prose prose-sm prose-gray max-w-none text-sm dark:prose-invert prose-a:text-accent-600 prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none prose-pre:bg-gray-100 prose-pre:text-xs dark:prose-pre:bg-gray-800"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}