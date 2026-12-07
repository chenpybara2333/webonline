"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, MessageSquare, Send, Trash2 } from "lucide-react";
import type { PostComment } from "@/lib/forum/types";
import {
  createCommentAction,
  deleteCommentAction,
  type CommentActionState,
} from "@/lib/actions/comments";
import { Avatar } from "./Avatar";
import { RelativeTime } from "./RelativeTime";

interface CommentSectionProps {
  postId: string;
  comments: PostComment[];
  currentUserId: string | null;
  supabaseConfigured: boolean;
}

function DeleteCommentButton({
  commentId,
  postId,
}: {
  commentId: string;
  postId: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          await deleteCommentAction(commentId, postId);
        });
      }}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {isPending ? "删除中" : "删除"}
    </button>
  );
}

export function CommentSection({
  postId,
  comments,
  currentUserId,
  supabaseConfigured,
}: CommentSectionProps) {
  const boundAction = createCommentAction.bind(null, postId);
  const [state, formAction, isPending] = useActionState<
    CommentActionState,
    FormData
  >(boundAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.successId) {
      formRef.current?.reset();
    }
  }, [state.successId]);

  return (
    <section className="mt-8 rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/80">
      <div className="flex items-center gap-2 border-b border-zinc-100 pb-4 dark:border-zinc-800">
        <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
          评论交流 ({comments.length})
        </h2>
      </div>

      {/* 发表评论表单 */}
      <div className="mt-5">
        {!supabaseConfigured ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            当前处于演示预览模式。前往{" "}
            <Link href="/setup" className="font-semibold underline">
              配置向导
            </Link>{" "}
            接入你的 Supabase 项目后，即可登录并发表真实评论。
          </div>
        ) : !currentUserId ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
            <span>登录后即可参与讨论、发表评论。</span>
            <div className="flex items-center gap-2">
              <Link
                href={`/login?next=/posts/${postId}`}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                去登录
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                注册账号
              </Link>
            </div>
          </div>
        ) : (
          <form ref={formRef} action={formAction} className="space-y-3">
            {state.error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{state.error}</span>
              </div>
            )}
            <textarea
              name="content"
              rows={3}
              required
              maxLength={3000}
              placeholder="写下你的观点、补充或提问..."
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {isPending ? "发送中..." : "发表评论"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 评论列表 */}
      <div className="mt-6 divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {comments.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
            还没有评论，快来抢占沙发吧！
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="py-4 first:pt-2 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <Link
                    href={`/users/${comment.author.username}`}
                    className="inline-flex items-center gap-2 font-medium text-zinc-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-indigo-400"
                  >
                    <Avatar
                      name={comment.author.display_name}
                      color={comment.author.avatar_color}
                      size="sm"
                    />
                    <span>{comment.author.display_name}</span>
                  </Link>
                  <span>·</span>
                  <RelativeTime date={comment.created_at} />
                </div>

                {currentUserId && currentUserId === comment.author_id && (
                  <DeleteCommentButton commentId={comment.id} postId={postId} />
                )}
              </div>

              <p className="mt-2.5 whitespace-pre-wrap pl-9 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {comment.content}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
