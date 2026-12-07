import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Calendar, Mail, MessageSquare, PenSquare } from "lucide-react";
import {
  getCommentsByAuthor,
  getCurrentUserWithProfile,
  getPostsByAuthor,
} from "@/lib/forum/queries";
import { formatFullDateTime } from "@/lib/forum/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ProfileEditForm } from "@/components/ProfileEditForm";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { PostCard } from "@/components/PostCard";
import { RelativeTime } from "@/components/RelativeTime";

export const metadata: Metadata = {
  title: "个人中心",
};

async function ProfileContent() {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const { user, profile } = await getCurrentUserWithProfile();
  if (!user) {
    redirect("/login?next=/profile");
  }

  if (!profile) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        无法读取个人资料，请确认已经在 Supabase SQL Editor 中运行{" "}
        <code className="font-mono">0001_initial_schema.sql</code>。
      </div>
    );
  }

  const [myPosts, myComments] = await Promise.all([
    getPostsByAuthor(user.id, user.id),
    getCommentsByAuthor(user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            个人中心
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" />
              {user.email}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              加入于 {formatFullDateTime(profile.created_at)}
            </span>
          </div>
        </div>

        <Link
          href={`/users/${profile.username}`}
          className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          查看我的公开主页 →
        </Link>
      </div>

      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/80">
        <h2 className="mb-5 text-base font-semibold text-zinc-950 dark:text-zinc-50">
          编辑公开资料（写入 Supabase profiles 表）
        </h2>
        <ProfileEditForm profile={profile} />
      </section>

      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/80">
        <h2 className="mb-5 text-base font-semibold text-zinc-950 dark:text-zinc-50">
          账号安全 · 修改登录密码
        </h2>
        <ChangePasswordForm />
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            我发布的帖子 ({myPosts.length})
          </h2>
          <Link
            href="/posts/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <PenSquare className="h-3.5 w-3.5" />
            发新帖
          </Link>
        </div>

        {myPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            你还没有发布过帖子，点击右上角「发新帖」试试看！
          </div>
        ) : (
          <div className="space-y-3.5">
            {myPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          我发表的评论 ({myComments.length})
        </h2>

        {myComments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            你还没有发表过评论。
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200/90 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/80">
            {myComments.map((item) => (
              <div key={item.id} className="p-4">
                <p className="line-clamp-2 whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200">
                  {item.content}
                </p>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  回复于{" "}
                  <Link
                    href={`/posts/${item.post_id}`}
                    className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {item.post_title}
                  </Link>{" "}
                  · <RelativeTime date={item.created_at} />
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="h-72 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
