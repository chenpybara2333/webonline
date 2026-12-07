import Link from "next/link";
import { Suspense } from "react";
import {
  Award,
  BookOpen,
  Clock,
  Database,
  Flame,
  MessageSquare,
  PenSquare,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import {
  getActiveMembers,
  getCategoriesWithCounts,
  getCommunityStats,
  getCurrentUserWithProfile,
  getPosts,
} from "@/lib/forum/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Avatar } from "@/components/Avatar";
import { Pagination } from "@/components/Pagination";
import { PostCard } from "@/components/PostCard";

const PAGE_SIZE = 10;

interface HomeSearchParams {
  category?: string;
  q?: string;
  sort?: string;
  page?: string;
}

function buildFilterUrl(params: {
  category?: string;
  q?: string;
  sort?: string;
  page?: number;
}) {
  const sp = new URLSearchParams();
  if (params.category && params.category !== "all") {
    sp.set("category", params.category);
  }
  if (params.q?.trim()) {
    sp.set("q", params.q.trim());
  }
  if (params.sort && params.sort !== "latest") {
    sp.set("sort", params.sort);
  }
  if (params.page && params.page > 1) {
    sp.set("page", String(params.page));
  }
  const qs = sp.toString();
  return qs ? `/?${qs}` : "/";
}

async function ForumFeedContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<HomeSearchParams>;
}) {
  const sp = await searchParamsPromise;
  const activeCategory = sp.category || "all";
  const query = sp.q?.trim() || "";
  const sort = sp.sort === "popular" ? "popular" : "latest";
  const parsedPage = Number(sp.page);
  const currentPage = Number.isFinite(parsedPage)
    ? Math.max(1, Math.floor(parsedPage))
    : 1;

  const [{ user }, categories, stats, activeMembers] = await Promise.all([
    getCurrentUserWithProfile(),
    getCategoriesWithCounts(),
    getCommunityStats(),
    getActiveMembers(5),
  ]);

  const {
    posts,
    totalCount,
    page: resolvedPage,
    totalPages,
    error,
  } = await getPosts({
    categorySlug: activeCategory,
    query,
    sort,
    page: currentPage,
    pageSize: PAGE_SIZE,
    currentUserId: user?.id ?? null,
  });

  const configured = isSupabaseConfigured();
  const totalCategoryPosts =
    categories.length > 0
      ? categories.reduce((sum, cat) => sum + cat.postCount, 0)
      : stats.postCount;
  const paginationSearchParams: Record<string, string | undefined> = {
    category: activeCategory !== "all" ? activeCategory : undefined,
    q: query || undefined,
    sort: sort !== "latest" ? sort : undefined,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      {/* 主内容流 */}
      <div className="min-w-0 space-y-5">
        {/* 搜索与排序工具栏 */}
        <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/80">
          <form action="/" method="get" className="relative flex-1">
            {activeCategory !== "all" && (
              <input type="hidden" name="category" value={activeCategory} />
            )}
            {sort !== "latest" && (
              <input type="hidden" name="sort" value={sort} />
            )}
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="搜索帖子标题或正文关键词..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pr-3.5 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </form>

          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950">
            <Link
              href={buildFilterUrl({
                category: activeCategory,
                q: query,
                sort: "latest",
              })}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                sort === "latest"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              最新
            </Link>
            <Link
              href={buildFilterUrl({
                category: activeCategory,
                q: query,
                sort: "popular",
              })}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                sort === "popular"
                  ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              最热
            </Link>
          </div>
        </div>

        {/* 版块筛选标签 */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildFilterUrl({ category: "all", q: query, sort })}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeCategory === "all"
                ? "bg-indigo-600 text-white shadow-xs"
                : "border border-zinc-200 bg-white text-zinc-700 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            }`}
          >
            <span>全部版块</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                activeCategory === "all"
                  ? "bg-white/20 text-white"
                  : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {totalCategoryPosts}
            </span>
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildFilterUrl({ category: cat.slug, q: query, sort })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeCategory === cat.slug
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                  activeCategory === cat.slug
                    ? "bg-white/20 text-white"
                    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {cat.postCount}
              </span>
            </Link>
          ))}
        </div>

        {/* 当前版块简介条 */}
        {(() => {
          const selectedCat =
            activeCategory !== "all"
              ? categories.find((cat) => cat.slug === activeCategory)
              : null;
          if (!selectedCat) return null;
          return (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 px-4 py-3 dark:border-indigo-900/50 dark:bg-indigo-950/25">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
                  {selectedCat.name}
                </p>
                {selectedCat.description && (
                  <p className="mt-0.5 text-xs text-indigo-800/80 dark:text-indigo-300/80">
                    {selectedCat.description}
                  </p>
                )}
              </div>
              <Link
                href={`/posts/new?category=${selectedCat.slug}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500"
              >
                <PenSquare className="h-3.5 w-3.5" />
                在此版块发帖
              </Link>
            </div>
          );
        })()}

        {/* 数据库表未初始化提示 */}
        {error && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="font-semibold">读取数据库时返回错误</p>
            <p className="mt-1 font-mono text-xs opacity-90">{error}</p>
            <p className="mt-2">
              如果你刚刚填好环境变量，可能还未在 Supabase SQL Editor 中执行建表脚本。请前往{" "}
              <Link href="/setup" className="font-semibold underline">
                /setup 配置向导
              </Link>{" "}
              一键复制并运行迁移 SQL。
            </p>
          </div>
        )}

        {/* 帖子列表 */}
        {!error &&
          (posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
                {query ? `没有找到包含「${query}」的帖子` : "这个版块还没有帖子"}
              </p>
              <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                成为第一位发起讨论的成员吧！
              </p>
              <div className="mt-5 flex justify-center gap-3">
                {query && (
                  <Link
                    href="/"
                    className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    清除搜索条件
                  </Link>
                )}
                <Link
                  href="/posts/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                >
                  <PenSquare className="h-4 w-4" />
                  发布第一篇帖子
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3.5">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>

              {totalPages > 1 ? (
                <Pagination
                  currentPage={resolvedPage}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  searchParams={paginationSearchParams}
                />
              ) : (
                <p className="pt-1 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  共 {totalCount} 篇帖子
                </p>
              )}
            </div>
          ))}
      </div>

      {/* 右侧边栏 */}
      <aside className="space-y-5">
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>参与社区讨论</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            分享你的 Vercel 部署经验、Supabase RLS 策略心得，或记录构建这个原型时的学习笔记。
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href={user ? "/posts/new" : "/register"}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500"
            >
              <PenSquare className="h-4 w-4" />
              {user ? "发布新帖" : "注册账号并加入"}
            </Link>
            {!user && (
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                已有账号？去登录
              </Link>
            )}
          </div>
        </div>

        {/* 社区概览统计 */}
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            社区概览
          </h2>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-zinc-950/70">
              <dt className="text-[11px] text-zinc-500">帖子</dt>
              <dd className="mt-1 flex items-center justify-center gap-1 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                {stats.postCount}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-zinc-950/70">
              <dt className="text-[11px] text-zinc-500">评论</dt>
              <dd className="mt-1 flex items-center justify-center gap-1 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                {stats.commentCount}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-zinc-950/70">
              <dt className="text-[11px] text-zinc-500">成员</dt>
              <dd className="mt-1 flex items-center justify-center gap-1 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                <Users className="h-3.5 w-3.5 text-emerald-500" />
                {stats.memberCount}
              </dd>
            </div>
          </dl>
        </div>

        {/* 活跃成员 */}
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            <Award className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            活跃成员
          </h2>
          {activeMembers.length === 0 ? (
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
              暂无社区成员，成为第一位加入的开发者吧。
            </p>
          ) : (
            <ul className="mt-3.5 space-y-2.5">
              {activeMembers.map((member) => (
                <li key={member.id}>
                  <Link
                    href={`/users/${member.username}`}
                    className="group flex items-center justify-between gap-2.5 rounded-xl p-1.5 -mx-1.5 transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar
                        name={member.display_name}
                        color={member.avatar_color}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-zinc-900 transition group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-indigo-400">
                          {member.display_name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {member.bio || `@${member.username}`}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {member.postCount} 帖
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 技术栈与学习状态 */}
        <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              全栈连接状态
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                configured
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {configured ? "已连接 Supabase" : "演示模式"}
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <li className="flex items-center justify-between">
              <span>前端框架</span>
              <span className="font-mono text-zinc-900 dark:text-zinc-200">
                Next.js 16 (App Router)
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>身份认证</span>
              <span className="font-mono text-zinc-900 dark:text-zinc-200">
                Supabase Auth SSR
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>数据库权限</span>
              <span className="font-mono text-zinc-900 dark:text-zinc-200">
                Postgres + RLS
              </span>
            </li>
          </ul>
          <Link
            href="/setup"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <BookOpen className="h-3.5 w-3.5" />
            打开配置检测 & 部署向导
          </Link>
        </div>
      </aside>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-36 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-36 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      </div>
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-36 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
      </div>
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
          WebOnline 开发者论坛
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          通过真实全栈原型学习 Vercel 自动化部署与 Supabase 认证、数据库及 RLS 权限管理。
        </p>
      </div>

      <Suspense fallback={<FeedSkeleton />}>
        <ForumFeedContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
