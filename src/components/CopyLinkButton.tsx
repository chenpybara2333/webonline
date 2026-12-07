"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";

interface CopyLinkButtonProps {
  className?: string;
}

export function CopyLinkButton({ className = "" }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (typeof window === "undefined") return;
    const url = window.location.href;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // 忽略剪贴板权限异常
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      title={copied ? "已复制帖子链接" : "复制帖子链接"}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
        copied
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300"
          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4" />
          <span>已复制</span>
        </>
      ) : (
        <>
          <Link2 className="h-4 w-4" />
          <span>复制链接</span>
        </>
      )}
    </button>
  );
}
