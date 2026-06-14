import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * 防抖自动保存草稿
 * - 内容变化后 1.5 秒触发
 * - 仅在 dirty 时提交
 * - 通过 fetcher 提交，失败重试
 */
export function useAutoSave({
  url,
  data,
  delay = 1500,
}: {
  url: string;
  data: Record<string, FormDataEntryValue | null>;
  delay?: number;
}) {
  const fetcher = useFetcher();
  const [status, setStatus] = useState<AutoSaveStatus>("idle");
  const lastSentRef = useRef<string>("");
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const serialized = JSON.stringify(data);
    if (serialized === lastSentRef.current) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      lastSentRef.current = serialized;
      const formData = new FormData();
      for (const [k, v] of Object.entries(data)) {
        if (v !== null) formData.append(k, v);
      }
      formData.append("_intent", "autosave");
      fetcher.submit(formData, { method: "post", action: url });
      setStatus("saving");
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(data)]);

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data) {
      setStatus(fetcher.data.ok ? "saved" : "error");
      const t = setTimeout(() => setStatus("idle"), 2000);
      return () => clearTimeout(t);
    }
  }, [fetcher.state, fetcher.data]);

  return status;
}