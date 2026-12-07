import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar } from "lucide-react";
import {
  getCurrentUserWithProfile,
  getPostsByAuthor,
  getUserProfileByUsername,
} from "@/lib/forum/queries";
import { Avatar } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { RelativeTime } from "@/components/RelativeTime";

export const metadata: Metadata = {
  title: "成员主页",
};

async function PublicUserContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ username: string }>;
}) {
  const [{ username }, { user }] = await Promise.all([
    paramsPromise,
    getCurrentUserWithProfile(),
  ]);

  const profile = await getUserProfileByUsername(decodeURIComponent(username));
  if (!profile) {
    notFound();
  }

  const posts = await getPostsByAuthor(profile.id, user?.id ?? null);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-4 w-4" />
        返回论坛首页
      </Link>

      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              name={profile.display_name}
              color={profile.avatar_color}
              size="lg"
            />
            <div>
              <h1 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
                {profile.display_name}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                @{profile.username}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-500">
                <Calendar className="h-3.5 w-3.5" />
                加入于 <RelativeTime date={profile.created_at} />
              </p>
            </div>
          </div>

          {user && user.id === profile.id && (
            <Link
              href="/profile"
              className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              编辑个人资料
            </Link>
          )}
        </div>

        {profile.bio && (
          <p className="mt-5 border-t border-zinc-100 pt-4 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
            {profile.bio}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          发布的帖子 ({posts.length})
        </h2>
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            这位成员暂时还没有发布过帖子。
          </div>
        ) : (
          <div className="space-y-3.5">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
      }
    >
      <PublicUserContent paramsPromise={params} />
    </Suspense>
  );
}
