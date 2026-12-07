"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toggleLikeAction } from "@/lib/actions/likes";

interface LikeButtonProps {
  postId: string;
  initialCount: number;
  initialLiked: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export function LikeButton({
  postId,
  initialCount,
  initialLiked,
  disabled = false,
  disabledReason,
}: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    if (disabled || isPending) return;
    setError(null);

    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((prev) => prev + (nextLiked ? 1 : -1));

    startTransition(async () => {
      const result = await toggleLikeAction(postId);
      if (result.error) {
        // 回滚乐观更新
        setLiked(!nextLiked);
        setCount((prev) => prev + (nextLiked ? -1 : 1));
        setError(result.error);
      }
    });
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled || isPending}
        title={disabled ? disabledReason : liked ? "取消点赞" : "点赞这篇帖子"}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
          liked
            ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
        <span>{count}</span>
      </button>
      {error && (
        <span className="text-xs text-rose-600 dark:text-rose-400">{error}</span>
      )}
    </div>
  );
}
