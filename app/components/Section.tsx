/**
 * 设置/管理页用的卡片小节
 * - 标题 + 圆角白底内容区
 * - gap 控制子元素垂直间距（默认 space-y-3）
 */
export function Section({
  title,
  children,
  gap = "space-y-3",
}: {
  title: string;
  children: React.ReactNode;
  gap?: string;
}) {
  return (
    <section className="mb-6">
      <h2 className="mb-3 font-serif text-lg font-bold text-gray-700 dark:text-gray-300">
        {title}
      </h2>
      <div
        className={`${gap} rounded-lg border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900`}
      >
        {children}
      </div>
    </section>
  );
}
