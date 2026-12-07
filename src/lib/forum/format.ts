import type { AvatarColor } from "./types";

export const AVATAR_COLOR_OPTIONS: {
  value: AvatarColor;
  label: string;
  bgClass: string;
  ringClass: string;
}[] = [
  {
    value: "indigo",
    label: "靛蓝",
    bgClass: "bg-indigo-600 text-white",
    ringClass: "ring-indigo-500",
  },
  {
    value: "emerald",
    label: "翡翠绿",
    bgClass: "bg-emerald-600 text-white",
    ringClass: "ring-emerald-500",
  },
  {
    value: "amber",
    label: "琥珀黄",
    bgClass: "bg-amber-500 text-white",
    ringClass: "ring-amber-500",
  },
  {
    value: "rose",
    label: "玫瑰红",
    bgClass: "bg-rose-600 text-white",
    ringClass: "ring-rose-500",
  },
  {
    value: "sky",
    label: "晴空蓝",
    bgClass: "bg-sky-600 text-white",
    ringClass: "ring-sky-500",
  },
  {
    value: "violet",
    label: "紫罗兰",
    bgClass: "bg-violet-600 text-white",
    ringClass: "ring-violet-500",
  },
];

export function getAvatarColorClass(color?: string | null): string {
  const found = AVATAR_COLOR_OPTIONS.find((item) => item.value === color);
  return found ? found.bgClass : "bg-indigo-600 text-white";
}

export function getInitials(name?: string | null): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "U";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (Number.isNaN(diffSeconds)) return "";
  if (diffSeconds < 60) return "刚刚";
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} 分钟前`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} 小时前`;
  if (diffSeconds < 86400 * 30) return `${Math.floor(diffSeconds / 86400)} 天前`;

  return date.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatFullDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function createExcerpt(content: string, maxLength = 150): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength)}…`;
}

/**
 * 估算中英文混排内容的阅读时长（分钟）。
 */
export function estimateReadingMinutes(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 1;
  const cjkCount = (trimmed.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const nonCjkWords = trimmed
    .replace(/[\u4e00-\u9fff]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = cjkCount / 320 + nonCjkWords / 200;
  return Math.max(1, Math.ceil(minutes));
}
