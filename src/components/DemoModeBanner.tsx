import Link from "next/link";
import { Database, ArrowRight } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function DemoModeBanner() {
  if (isSupabaseConfigured()) {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm sm:px-6">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>演示预览模式</strong>：尚未检测到{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs dark:bg-amber-900/70">
              .env.local
            </code>{" "}
            中的 Supabase 配置，当前展示示例帖子。
          </span>
        </div>
        <Link
          href="/setup"
          className="inline-flex items-center gap-1 font-medium text-amber-800 underline decoration-amber-400 underline-offset-4 hover:text-amber-950 dark:text-amber-300 dark:hover:text-amber-100"
        >
          前往配置向导
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
