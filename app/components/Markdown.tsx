/**
 * 服务端编译好的 HTML 用此组件渲染
 * 自带 prose 排版样式（暗色模式自动适配）
 */
export function Markdown({ html }: { html: string }) {
  return (
    <div
      className="prose prose-gray max-w-none dark:prose-invert prose-headings:font-serif prose-headings:font-bold prose-a:text-accent-600 dark:prose-a:text-accent-400 prose-code:before:content-none prose-code:after:content-none prose-pre:bg-transparent prose-pre:p-0"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}