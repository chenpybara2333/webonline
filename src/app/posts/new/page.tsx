import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCategories, getCurrentUserWithProfile } from "@/lib/forum/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPostAction } from "@/lib/actions/posts";
import { PostForm } from "@/components/PostForm";

export const metadata: Metadata = {
  title: "发布新帖",
};

interface NewPostSearchParams {
  category?: string;
}

async function NewPostContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<NewPostSearchParams>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
        <h2 className="text-base font-semibold">尚未连接 Supabase 数据库</h2>
        <p className="mt-2 leading-relaxed">
          发布真实帖子需要先连接你的 Supabase 项目并执行初始化 SQL 迁移。完成配置后即可注册账号并发帖。
        </p>
        <div className="mt-4">
          <Link
            href="/setup"
            className="inline-flex rounded-xl bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-500"
          >
            前往配置向导
          </Link>
        </div>
      </div>
    );
  }

  const [{ user }, categories, sp] = await Promise.all([
    getCurrentUserWithProfile(),
    getCategories(),
    searchParamsPromise,
  ]);

  if (!user) {
    redirect("/login?next=/posts/new");
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
        <h2 className="text-base font-semibold">未找到论坛版块数据</h2>
        <p className="mt-2">
          请先在 Supabase SQL Editor 运行{" "}
          <code className="font-mono">supabase/migrations/0001_initial_schema.sql</code>{" "}
          以创建版块和帖子表。
        </p>
        <Link
          href="/setup"
          className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white"
        >
          查看迁移脚本
        </Link>
      </div>
    );
  }

  const preselectedCategory = sp.category
    ? categories.find((cat) => cat.slug === sp.category)
    : undefined;

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <PostForm
        categories={categories}
        action={createPostAction}
        submitLabel="发布帖子"
        cancelHref="/"
        initialValues={
          preselectedCategory
            ? { title: "", categoryId: preselectedCategory.id, content: "" }
            : undefined
        }
      />
    </div>
  );
}

export default function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<NewPostSearchParams>;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          返回论坛首页
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          发布新帖
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          分享你的学习记录、技术思考或问题，帖子将实时存入 Supabase PostgreSQL 数据库。
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        }
      >
        <NewPostContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
