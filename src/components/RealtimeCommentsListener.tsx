"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface RealtimeCommentsListenerProps {
  postId: string;
  enabled: boolean;
}

type ConnectionStatus = "connecting" | "subscribed" | "closed";

export function RealtimeCommentsListener({
  postId,
  enabled,
}: RealtimeCommentsListenerProps) {
  const router = useRouter();
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    if (!enabled || !postId) return;

    let isActive = true;
    let supabase: ReturnType<typeof createSupabaseBrowserClient>;

    try {
      supabase = createSupabaseBrowserClient();
    } catch {
      Promise.resolve().then(() => {
        if (isActive) {
          setStatus("closed");
        }
      });
      return () => {
        isActive = false;
      };
    }

    const channel = supabase
      .channel(`comments-post-${postId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `post_id=eq.${postId}`,
        },
        () => {
          if (isActive) {
            router.refresh();
          }
        }
      )
      .subscribe((channelStatus) => {
        if (!isActive) return;

        if (channelStatus === "SUBSCRIBED") {
          setStatus("subscribed");
        } else if (
          channelStatus === "CLOSED" ||
          channelStatus === "CHANNEL_ERROR" ||
          channelStatus === "TIMED_OUT"
        ) {
          setStatus("closed");
        }
      });

    return () => {
      isActive = false;
      void supabase.removeChannel(channel);
    };
  }, [enabled, postId, router]);

  if (!enabled || status === "closed") {
    return null;
  }

  if (status === "subscribed") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
        title="已连接 Supabase Realtime，新评论将自动同步"
      >
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        实时同步
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/80 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
      title="正在连接评论实时同步服务"
    >
      <span
        className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400 dark:bg-zinc-500"
        aria-hidden="true"
      />
      连接中
    </span>
  );
}
