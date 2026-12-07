import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Pin } from "lucide-react";
import {
  getCurrentUserWithProfile,
  getPostWithComments,
} from "@/lib/forum/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { estimateReadingMinutes } from "@/lib/forum/format";
import { Avatar } from "@/components/Avatar";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { LikeButton } from "@/components/LikeButton";
import { DeletePostButton } from "@/components/DeletePostButton";
import { CommentSection } from "@/components/CommentSection";
import { MarkdownContent } from "@/components/MarkdownContent";
import { RelativeTime } from "@/components/RelativeTime";

export const metadata: Metadata = {
  title: "帖子详情",
};

async function PostDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, { user }] = await Promise.all([
    paramsPromise,
    getCurrentUserWithProfile(),
  ]);

  const { post, comments } = await getPostWithComments(id, user?.id ?? null);

  if (!post) {
    notFound();
  }

  const configured = isSupabaseConfigured();
  const isAuthor = Boolean(configured && user && user.id === post.author_id);
  const isEdited = Boolean(
    post.updated_at && post.updated_at !== post.created_at
  );

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        返回讨论列表
      </Link>

      <article className="mt-4 rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex flex-wrap items-center gap-2">
          {post.is_pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              <Pin className="h-3 w-3" />
              置顶
            </span>
          )}
          <Link
            href={`/?category=${post.category.slug}`}
            className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            {post.category.name}
          </Link>
        </div>

        <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
          {post.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-5 dark:border-zinc-800">
          <Link
            href={`/users/${post.author.username}`}
            className="inline-flex items-center gap-3 group"
          >
            <Avatar
              name={post.author.display_name}
              color={post.author.avatar_color}
              size="md"
            />
            <div>
              <p className="text-sm font-semibold text-zinc-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                {post.author.display_name}
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                <span>@{post.author.username}</span>
                <span>·</span>
                <span>
                  发布于 <RelativeTime date={post.created_at} />
                </span>
                <span>·</span>
                <span>约 {estimateReadingMinutes(post.content)} 分钟阅读</span>
                {isEdited && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      已编辑 · <RelativeTime date={post.updated_at} />
                    </span>
                  </>
                )}
              </p>
            </div>
          </Link>

          {isAuthor && (
            <div className="flex items-center gap-2">
              <Link
                href={`/posts/${post.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                编辑
              </Link>
              <DeletePostButton postId={post.id} />
            </div>
          )}
        </div>

        <div className="mt-6">
          <MarkdownContent
            content={post.content}
            className="text-[15px] leading-7"
          />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-100 pt-5 dark:border-zinc-800">
          <div className="flex flex-wrap items-start gap-2.5">
            <LikeButton
              postId={post.id}
              initialCount={post.likeCount}
              initialLiked={post.viewerHasLiked}
              disabled={!configured || !user}
              disabledReason={
                !configured ? "演示模式暂不支持点赞" : "请先登录后再点赞"
              }
            />
            <CopyLinkButton />
          </div>
          {!user && configured && (
            <Link
              href={`/login?next=/posts/${post.id}`}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              登录后可点赞和发表评论 →
            </Link>
          )}
        </div>
      </article>

      <CommentSection
        postId={post.id}
        comments={comments}
        currentUserId={user?.id ?? null}
        supabaseConfigured={configured}
      />
    </div>
  );
}

export default function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="h-72 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-56 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
      }
    >
      <PostDetailContent paramsPromise={params} />
    </Suspense>
  );
}
