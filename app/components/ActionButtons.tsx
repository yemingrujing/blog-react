import { useFetcher } from "react-router";
import { useEffect, useState } from "react";

/**
 * 点赞按钮（乐观更新）
 */
export function LikeButton({
  postId,
  initialCount,
  initialLiked,
}: {
  postId: string;
  initialCount: number;
  initialLiked: boolean;
}) {
  const fetcher = useFetcher();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    if (fetcher.data && typeof fetcher.data === "object") {
      const d = fetcher.data as any;
      if (typeof d.liked === "boolean") setLiked(d.liked);
      if (typeof d.count === "number") setCount(d.count);
    }
  }, [fetcher.data]);

  function handleClick() {
    // 乐观更新
    const newLiked = !liked;
    setLiked(newLiked);
    setCount((c) => c + (newLiked ? 1 : -1));
    const fd = new FormData();
    fd.append("postId", postId);
    fetcher.submit(fd, { method: "post", action: "/api/like" });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
        liked
          ? "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
          : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
      }`}
      aria-label={liked ? "取消点赞" : "点赞"}
    >
      <span>{liked ? "♥" : "♡"}</span>
      <span>{count}</span>
    </button>
  );
}

export function BookmarkButton({
  postId,
  initialCount,
  initialBookmarked,
}: {
  postId: string;
  initialCount: number;
  initialBookmarked: boolean;
}) {
  const fetcher = useFetcher();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    if (fetcher.data && typeof fetcher.data === "object") {
      const d = fetcher.data as any;
      if (typeof d.bookmarked === "boolean") setBookmarked(d.bookmarked);
      if (typeof d.count === "number") setCount(d.count);
    }
  }, [fetcher.data]);

  function handleClick() {
    const newBookmarked = !bookmarked;
    setBookmarked(newBookmarked);
    setCount((c) => c + (newBookmarked ? 1 : -1));
    const fd = new FormData();
    fd.append("postId", postId);
    fetcher.submit(fd, { method: "post", action: "/api/bookmark" });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
        bookmarked
          ? "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400"
          : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
      }`}
      aria-label={bookmarked ? "取消收藏" : "收藏"}
    >
      <span>{bookmarked ? "★" : "☆"}</span>
      <span>{count}</span>
    </button>
  );
}