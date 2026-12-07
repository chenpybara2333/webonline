"use client";

import { useEffect, useState } from "react";
import { formatRelativeTime } from "@/lib/forum/format";

interface RelativeTimeProps {
  date: string;
  className?: string;
}

function formatStaticDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return isoDate.slice(0, 10);
}

/**
 * 在客户端计算相对时间（如「5 分钟前」），
 * 避免在 Next.js 16 cacheComponents 预渲染阶段调用 Date.now() 引发警告或水合不一致。
 */
export function RelativeTime({ date, className }: RelativeTimeProps) {
  const [label, setLabel] = useState(() => formatStaticDate(date));

  useEffect(() => {
    const update = () => setLabel(formatRelativeTime(date));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [date]);

  return (
    <time dateTime={date} title={date} className={className}>
      {label}
    </time>
  );
}
