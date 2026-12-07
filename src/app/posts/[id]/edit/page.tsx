import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getCategories,
  getCurrentUserWithProfile,
  getPostWithComments,
} from "@/lib/forum/queries";
import { updatePostAction } from "@/lib/actions/posts";
import { PostForm } from "@/components/PostForm";

export const metadata: Metadata = {
  title: "编辑帖子",
};

async function EditPostContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [{ id }, { user }, categories] = await Promise.all([
    paramsPromise,
    getCurrentUserWithProfile(),
    getCategories(),
  ]);

  if (!user) {
    redirect(`/login?next=/posts/${id}/edit`);
  }

  const { post } = await getPostWithComments(id, user.id);
  if (!post) {
    notFound();
  }

  if (post.author_id !== user.id) {
    redirect(`/posts/${id}`);
  }

  const boundUpdate = updatePostAction.bind(null, post.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/posts/${post.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          返回帖子详情
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          编辑帖子
        </h1>
      </div>

      <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
        <PostForm
          categories={categories}
          action={boundUpdate}
          submitLabel="保存修改"
          cancelHref={`/posts/${post.id}`}
          initialValues={{
            title: post.title,
            categoryId: post.category_id,
            content: post.content,
          }}
        />
      </div>
    </div>
  );
}

export default function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      }
    >
      <EditPostContent paramsPromise={params} />
    </Suspense>
  );
}
