"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bold,
  Code,
  Eye,
  FileCode2,
  Italic,
  Link2,
  List,
  Pencil,
  Quote,
} from "lucide-react";
import type { Category } from "@/lib/forum/types";
import type { PostFormState } from "@/lib/actions/posts";
import { MarkdownContent } from "./MarkdownContent";

const MAX_CONTENT_LENGTH = 10000;

type FormatAction =
  | "bold"
  | "italic"
  | "inlineCode"
  | "codeBlock"
  | "quote"
  | "list"
  | "link";

const TOOLBAR_ITEMS: {
  action: FormatAction;
  label: string;
  icon: typeof Bold;
}[] = [
  { action: "bold", label: "粗体", icon: Bold },
  { action: "italic", label: "斜体", icon: Italic },
  { action: "inlineCode", label: "行内代码", icon: Code },
  { action: "codeBlock", label: "代码块", icon: FileCode2 },
  { action: "quote", label: "引用", icon: Quote },
  { action: "list", label: "无序列表", icon: List },
  { action: "link", label: "链接", icon: Link2 },
];

interface PostFormProps {
  categories: Category[];
  action: (prevState: PostFormState, formData: FormData) => Promise<PostFormState>;
  submitLabel: string;
  cancelHref: string;
  initialValues?: {
    title: string;
    categoryId: number;
    content: string;
  };
}

export function PostForm({
  categories,
  action,
  submitLabel,
  cancelHref,
  initialValues,
}: PostFormProps) {
  const [state, formAction, isPending] = useActionState<PostFormState, FormData>(
    action,
    {}
  );
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [content, setContent] = useState(initialValues?.content ?? "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleFormat = (formatAction: FormatAction) => {
    const textarea = textareaRef.current;
    const start = textarea ? textarea.selectionStart : content.length;
    const end = textarea ? textarea.selectionEnd : content.length;
    const before = content.slice(0, start);
    const selected = content.slice(start, end);
    const after = content.slice(end);
    const needsLeadingNewline = before.length > 0 && !before.endsWith("\n");
    const needsTrailingNewline = after.length > 0 && !after.startsWith("\n");

    let insertion = "";
    let selStart = start;
    let selEnd = end;

    switch (formatAction) {
      case "bold": {
        const inner = selected || "加粗文本";
        insertion = `**${inner}**`;
        selStart = start + 2;
        selEnd = selStart + inner.length;
        break;
      }
      case "italic": {
        const inner = selected || "斜体文本";
        insertion = `*${inner}*`;
        selStart = start + 1;
        selEnd = selStart + inner.length;
        break;
      }
      case "inlineCode": {
        const inner = selected || "code";
        insertion = `\`${inner}\``;
        selStart = start + 1;
        selEnd = selStart + inner.length;
        break;
      }
      case "codeBlock": {
        const prefix = `${needsLeadingNewline ? "\n" : ""}\`\`\`ts\n`;
        const inner = selected || "// 在此输入代码";
        const suffix = `\n\`\`\`${needsTrailingNewline ? "\n" : ""}`;
        insertion = `${prefix}${inner}${suffix}`;
        selStart = start + prefix.length;
        selEnd = selStart + inner.length;
        break;
      }
      case "quote": {
        const prefix = needsLeadingNewline ? "\n" : "";
        if (selected) {
          const quoted = selected
            .split("\n")
            .map((line) => `> ${line}`)
            .join("\n");
          insertion = `${prefix}${quoted}`;
          selStart = start + prefix.length;
          selEnd = selStart + quoted.length;
        } else {
          const placeholder = "引用内容";
          insertion = `${prefix}> ${placeholder}`;
          selStart = start + prefix.length + 2;
          selEnd = selStart + placeholder.length;
        }
        break;
      }
      case "list": {
        const prefix = needsLeadingNewline ? "\n" : "";
        if (selected) {
          const items = selected
            .split("\n")
            .map((line) => `- ${line}`)
            .join("\n");
          insertion = `${prefix}${items}`;
          selStart = start + prefix.length;
          selEnd = selStart + items.length;
        } else {
          const placeholder = "列表项";
          insertion = `${prefix}- ${placeholder}`;
          selStart = start + prefix.length + 2;
          selEnd = selStart + placeholder.length;
        }
        break;
      }
      case "link": {
        const label = selected || "链接描述";
        const url = "https://example.com";
        insertion = `[${label}](${url})`;
        if (selected) {
          selStart = start + label.length + 3;
          selEnd = selStart + url.length;
        } else {
          selStart = start + 1;
          selEnd = selStart + label.length;
        }
        break;
      }
    }

    const nextValue = `${before}${insertion}${after}`;
    if (nextValue.length > MAX_CONTENT_LENGTH) {
      return;
    }

    setContent(nextValue);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  };

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="categoryId"
          className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          所属版块
        </label>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={initialValues?.categoryId ?? categories[0]?.id ?? ""}
          required
          className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name} — {cat.description}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="title"
          className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          帖子标题
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          minLength={3}
          maxLength={120}
          defaultValue={initialValues?.title ?? ""}
          placeholder="例如：第一次用 Vercel + Supabase 部署全栈项目的踩坑记录"
          className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="content"
            className="text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            正文内容
          </label>
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setTab("write")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                tab === "write"
                  ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              }`}
            >
              <Pencil className="h-3 w-3" />
              编辑
            </button>
            <button
              type="button"
              onClick={() => setTab("preview")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                tab === "preview"
                  ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400"
              }`}
            >
              <Eye className="h-3 w-3" />
              预览
            </button>
          </div>
        </div>

        {tab === "write" && (
          <div
            role="toolbar"
            aria-label="Markdown 格式工具栏"
            className="flex flex-wrap items-center gap-1 rounded-t-xl border border-b-0 border-zinc-300 bg-zinc-50/90 px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900/80"
          >
            {TOOLBAR_ITEMS.map(({ action: itemAction, label, icon: Icon }) => (
              <button
                key={itemAction}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => handleFormat(itemAction)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/70 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          id="content"
          name="content"
          rows={11}
          required
          minLength={5}
          maxLength={MAX_CONTENT_LENGTH}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="写下你的想法、遇到的问题、代码思路或学习笔记……（支持 Markdown 语法）"
          className={`w-full rounded-b-xl border border-zinc-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 ${
            tab === "preview" ? "hidden" : "block"
          }`}
        />

        {tab === "preview" && (
          <div className="min-h-[264px] rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3.5 text-sm leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-200">
            {content.trim() ? (
              <MarkdownContent content={content} />
            ) : (
              <span className="text-zinc-400">暂无内容可预览</span>
            )}
          </div>
        )}

        <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>支持 Markdown：标题、粗体、代码块、引用、列表与链接</span>
          <span
            className={
              content.length >= MAX_CONTENT_LENGTH
                ? "font-medium text-rose-600 dark:text-rose-400"
                : content.length >= 9000
                  ? "font-medium text-amber-600 dark:text-amber-400"
                  : ""
            }
          >
            {content.length} / {MAX_CONTENT_LENGTH}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href={cancelHref}
          className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          取消
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "提交中..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
