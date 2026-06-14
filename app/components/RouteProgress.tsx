import { useEffect, useState } from "react";
import { useNavigation } from "react-router";

/**
 * 路由切换顶部进度条
 * - useNavigation().state === "loading" 时显示
 * - 200ms 后强制完成（防止闪烁）
 */
export function RouteProgress() {
  const navigation = useNavigation();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (navigation.state === "loading") {
      setVisible(true);
      setProgress(10);
      const timer1 = setTimeout(() => setProgress(60), 100);
      const timer2 = setTimeout(() => setProgress(80), 300);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    } else {
      setProgress(100);
      const timer = setTimeout(() => setVisible(false), 200);
      return () => clearTimeout(timer);
    }
  }, [navigation.state]);

  if (!visible) return null;

  return (
    <div
      role="progressbar"
      aria-valuenow={progress}
      aria-label="页面加载中"
      className="fixed top-0 right-0 left-0 z-50 h-0.5 bg-accent-200 dark:bg-accent-900"
    >
      <div
        className="h-full bg-accent-600 transition-all duration-300 ease-out dark:bg-accent-400"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}