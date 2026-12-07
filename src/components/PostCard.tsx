import Link from "next/link";
import { Heart, MessageSquare, Pin } from "lucide-react";
import type { ForumPost } from "@/lib/forum/types";
import { createExcerpt } from "@/lib/forum/format";
import { Avatar } from "./Avatar";
import { RelativeTime } from "./RelativeTime";

interface PostCardProps {
  post: ForumPost;
}

export function PostCard({ post }: PostCardProps) {
  return (
    <article className="group rounded-2xl border border-zinc-200/90 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-indigo-800">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-zinc-500 dark:text-zinc-400">
          <Link
            href={`/users/${post.author.username}`}
            className="inline-flex items-center gap-2 font-medium text-zinc-800 hover:text-indigo-600 dark:text-zinc-200 dark:hover:text-indigo-400"
          >
            <Avatar
              name={post.author.display_name}
              color={post.author.avatar_color}
              size="sm"
            />
            <span>{post.author.display_name}</span>
          </Link>
          <span>·</span>
          <RelativeTime date={post.created_at} />
        </div>

        <div className="flex items-center gap-1.5">
          {post.is_pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              <Pin className="h-3 w-3" />
              置顶
            </span>
          )}
          <Link
            href={`/?category=${post.category.slug}`}
            className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {post.category.name}
          </Link>
        </div>
      </div>

      <Link href={`/posts/${post.id}`} className="mt-3 block">
        <h2 className="text-lg font-semibold leading-snug text-zinc-950 transition group-hover:text-indigo-600 dark:text-zinc-50 dark:group-hover:text-indigo-400">
          {post.title}
        </h2>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {createExcerpt(post.content, 180)}
        </p>
      </Link>

      <div className="mt-4 flex items-center gap-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
        <span
          className={`inline-flex items-center gap-1 ${
            post.viewerHasLiked ? "text-rose-600 dark:text-rose-400" : ""
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${post.viewerHasLiked ? "fill-current" : ""}`}
          />
          {post.likeCount} 赞
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="h-3.5 w-3.5" />
          {post.commentCount} 评论
        </span>
      </div>
    </article>
  );
}
