"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Eye, Pencil } from "lucide-react";
import type { Category } from "@/lib/forum/types";
import type { PostFormState } from "@/lib/actions/posts";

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

        <textarea
          id="content"
          name="content"
          rows={11}
          required
          minLength={5}
          maxLength={10000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="写下你的想法、遇到的问题、代码思路或学习笔记……"
          className={`w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 ${
            tab === "preview" ? "hidden" : "block"
          }`}
        />

        {tab === "preview" && (
          <div className="min-h-[264px] whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3 text-sm leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-200">
            {content.trim() || (
              <span className="text-zinc-400">暂无内容可预览</span>
            )}
          </div>
        )}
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
