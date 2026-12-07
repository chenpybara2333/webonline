"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type {
  AdminCategoryItem,
  AdminCommentItem,
  AdminDashboardData,
  AdminMemberItem,
  AdminPostItem,
} from "@/lib/admin/queries";
import {
  adminCreateCategoryAction,
  adminDeleteCategoryAction,
  adminDeleteCommentAction,
  adminDeletePostAction,
  adminLogoutAction,
  adminMovePostCategoryAction,
  adminTogglePinPostAction,
  adminUpdateCategoryAction,
  adminUpdateMemberRoleAction,
  type AdminActionResult,
} from "@/lib/actions/admin";
import { Avatar } from "@/components/Avatar";
import { RelativeTime } from "@/components/RelativeTime";

export type AdminTab =
  | "overview"
  | "posts"
  | "comments"
  | "categories"
  | "members";

interface AdminDashboardClientProps {
  adminUsername: string;
  initialTab: AdminTab;
  data: AdminDashboardData;
}

const ROLE_LABELS: Record<AdminMemberItem["role"], { label: string; cls: string }> = {
  admin: {
    label: "管理员",
    cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300",
  },
  moderator: {
    label: "版主",
    cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
  },
  member: {
    label: "普通成员",
    cls: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export function AdminDashboardClient({
  adminUsername,
  initialTab,
  data,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isRefreshing, startRefresh] = useTransition();
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catEditDraft, setCatEditDraft] = useState<{
    name: string;
    description: string;
    sortOrder: number;
  }>({ name: "", description: "", sortOrder: 0 });

  const [catFormState, catFormAction, catFormPending] = useActionState<
    AdminActionResult,
    FormData
  >(adminCreateCategoryAction, {});
  const catFormRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (catFormState.success) {
      catFormRef.current?.reset();
      router.refresh();
    }
  }, [catFormState, router]);

  const normalizedSearch = search.trim().toLowerCase();

  const filteredPosts = useMemo(() => {
    if (!normalizedSearch) return data.posts;
    return data.posts.filter(
      (p) =>
        p.title.toLowerCase().includes(normalizedSearch) ||
        p.author_display_name.toLowerCase().includes(normalizedSearch) ||
        p.author_username.toLowerCase().includes(normalizedSearch) ||
        p.category_name.toLowerCase().includes(normalizedSearch)
    );
  }, [data.posts, normalizedSearch]);

  const filteredComments = useMemo(() => {
    if (!normalizedSearch) return data.comments;
    return data.comments.filter(
      (c) =>
        c.content.toLowerCase().includes(normalizedSearch) ||
        c.post_title.toLowerCase().includes(normalizedSearch) ||
        c.author_display_name.toLowerCase().includes(normalizedSearch) ||
        c.author_username.toLowerCase().includes(normalizedSearch)
    );
  }, [data.comments, normalizedSearch]);

  const filteredMembers = useMemo(() => {
    if (!normalizedSearch) return data.members;
    return data.members.filter(
      (m) =>
        m.display_name.toLowerCase().includes(normalizedSearch) ||
        m.username.toLowerCase().includes(normalizedSearch) ||
        m.role.toLowerCase().includes(normalizedSearch)
    );
  }, [data.members, normalizedSearch]);

  async function runAction(
    key: string,
    fn: () => Promise<AdminActionResult>
  ) {
    setFeedback(null);
    setPendingKey(key);
    try {
      const result = await fn();
      setFeedback(result);
      setConfirmDeleteKey(null);
      if (result.success) {
        router.refresh();
      }
    } finally {
      setPendingKey(null);
    }
  }

  function handleTabChange(nextTab: AdminTab) {
    setTab(nextTab);
    setSearch("");
    setConfirmDeleteKey(null);
    setEditingCatId(null);
    if (typeof window !== "undefined") {
      const url = nextTab === "overview" ? "/admin" : `/admin?tab=${nextTab}`;
      window.history.replaceState(null, "", url);
    }
  }

  const tabs: { id: AdminTab; label: string; count?: number; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "数据概览", icon: LayoutDashboard },
    { id: "posts", label: "帖子管理", count: data.stats.postCount, icon: FileText },
    { id: "comments", label: "评论管理", count: data.stats.commentCount, icon: MessageSquare },
    { id: "categories", label: "版块管理", count: data.stats.categoryCount, icon: FolderKanban },
    { id: "members", label: "成员管理", count: data.stats.memberCount, icon: Users },
  ];

  return (
    <div className="space-y-6">
      {/* 顶部栏 */}
      <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200/90 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                WebOnline 管理员控制台
              </h1>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                {adminUsername}
              </span>
              {data.writeMode === "service_role" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  完全读写权限
                </span>
              ) : data.writeMode === "rls_fallback" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  实时只读（需 Secret Key 解锁全表写权限）
                </span>
              ) : (
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  演示数据模式
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              集中管理社区帖子、置顶状态、评论内容、版块分类与成员角色权限。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            刷新数据
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            返回前台
          </Link>
          <form action={adminLogoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              退出后台
            </button>
          </form>
        </div>
      </div>

      {/* Service Role Key 引导横幅 */}
      {data.writeMode === "rls_fallback" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold">
              已实时读取你的 Supabase 数据库；如需在后台执行「置顶 / 删帖 / 删评论 / 建版块 / 改成员角色」等写操作：
            </p>
            <p>
              在 Supabase Dashboard → <strong>Project Settings → API Keys</strong> 复制{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-900/70">
                Secret key (service_role)
              </code>
              ，添加到本地 <code className="font-mono">.env.local</code> 和 Vercel 环境变量中的{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-900/70">
                SUPABASE_SERVICE_ROLE_KEY
              </code>
              （该密钥仅在服务端运行，绝不暴露给浏览器）。
            </p>
          </div>
        </div>
      )}

      {/* 数据库查询错误提示 */}
      {data.error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>读取后台数据时发生错误：{data.error}</span>
        </div>
      )}

      {/* 操作反馈横幅 */}
      {feedback && (
        <div
          className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
            feedback.error
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.error ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.error ?? feedback.success}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium opacity-75 hover:opacity-100"
          >
            关闭
          </button>
        </div>
      )}

      {/* 标签页切换导航 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="管理后台菜单"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-zinc-200/90 bg-white p-1.5 dark:border-zinc-800 dark:bg-zinc-900/80"
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {typeof item.count === "number" && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {(tab === "posts" || tab === "comments" || tab === "members") && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === "posts"
                  ? "筛选标题、作者或版块..."
                  : tab === "comments"
                    ? "筛选评论内容或作者..."
                    : "筛选昵称、用户名或角色..."
              }
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
        )}
      </div>

      {/* ================= 概览面板 ================= */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="帖子总数"
              value={data.stats.postCount}
              sub={`近 7 天新增 ${data.stats.recentPosts7d} · 置顶 ${data.stats.pinnedCount}`}
              icon={FileText}
              accent="text-indigo-600 dark:text-indigo-400"
            />
            <StatCard
              title="评论总数"
              value={data.stats.commentCount}
              sub={`近 7 天新增 ${data.stats.recentComments7d} 条`}
              icon={MessageSquare}
              accent="text-sky-600 dark:text-sky-400"
            />
            <StatCard
              title="注册成员"
              value={data.stats.memberCount}
              sub={`共 ${data.stats.categoryCount} 个社区版块`}
              icon={Users}
              accent="text-emerald-600 dark:text-emerald-400"
            />
            <StatCard
              title="累计点赞"
              value={data.stats.likeCount}
              sub="社区互动热度指标"
              icon={Heart}
              accent="text-rose-600 dark:text-rose-400"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* 最新帖子 */}
            <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  最新发布的帖子
                </h2>
                <button
                  type="button"
                  onClick={() => handleTabChange("posts")}
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  全部管理 →
                </button>
              </div>
              {data.posts.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">暂无帖子</p>
              ) : (
                <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {data.posts.slice(0, 5).map((post) => (
                    <li
                      key={post.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/posts/${post.id}`}
                          className="block truncate font-medium text-zinc-900 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400"
                        >
                          {post.is_pinned && (
                            <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                              置顶
                            </span>
                          )}
                          {post.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {post.author_display_name} · {post.category_name} ·{" "}
                          <RelativeTime date={post.created_at} />
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-zinc-500">
                        {post.commentCount} 评 · {post.likeCount} 赞
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* 最新评论 */}
            <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  最新评论动态
                </h2>
                <button
                  type="button"
                  onClick={() => handleTabChange("comments")}
                  className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  全部管理 →
                </button>
              </div>
              {data.comments.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">暂无评论</p>
              ) : (
                <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {data.comments.slice(0, 5).map((comment) => (
                    <li key={comment.id} className="py-2.5 text-sm">
                      <p className="line-clamp-2 text-zinc-800 dark:text-zinc-200">
                        {comment.content}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {comment.author_display_name} 评论于{" "}
                        <Link
                          href={`/posts/${comment.post_id}`}
                          className="text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {comment.post_title}
                        </Link>{" "}
                        · <RelativeTime date={comment.created_at} />
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ================= 帖子管理 ================= */}
      {tab === "posts" && (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
          {filteredPosts.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              没有匹配的帖子记录
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredPosts.map((post: AdminPostItem) => {
                const delKey = `post-del-${post.id}`;
                const pinKey = `post-pin-${post.id}`;
                return (
                  <div
                    key={post.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {post.is_pinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                            <Pin className="h-3 w-3" />
                            置顶
                          </span>
                        )}
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {post.category_name}
                        </span>
                        <Link
                          href={`/posts/${post.id}`}
                          className="truncate text-sm font-semibold text-zinc-950 hover:text-indigo-600 dark:text-zinc-50 dark:hover:text-indigo-400"
                        >
                          {post.title}
                        </Link>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>
                          作者：{post.author_display_name} (@{post.author_username})
                        </span>
                        <span>
                          <RelativeTime date={post.created_at} />
                        </span>
                        <span>{post.likeCount} 赞</span>
                        <span>{post.commentCount} 评论</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap shrink-0 items-center gap-2">
                      {data.categories.length > 1 && (
                        <select
                          aria-label={`修改帖子「${post.title}」的所属版块`}
                          value={post.category_id}
                          disabled={pendingKey === `post-cat-${post.id}`}
                          onChange={(e) => {
                            const nextCatId = Number(e.target.value);
                            if (nextCatId && nextCatId !== post.category_id) {
                              void runAction(`post-cat-${post.id}`, () =>
                                adminMovePostCategoryAction(post.id, nextCatId)
                              );
                            }
                          }}
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
                        >
                          {data.categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        disabled={pendingKey === pinKey}
                        onClick={() =>
                          runAction(pinKey, () =>
                            adminTogglePinPostAction(post.id, !post.is_pinned)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        {post.is_pinned ? (
                          <>
                            <PinOff className="h-3.5 w-3.5" />
                            取消置顶
                          </>
                        ) : (
                          <>
                            <Pin className="h-3.5 w-3.5" />
                            置顶
                          </>
                        )}
                      </button>

                      {confirmDeleteKey === delKey ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={pendingKey === delKey}
                            onClick={() =>
                              runAction(delKey, () => adminDeletePostAction(post.id))
                            }
                            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                          >
                            {pendingKey === delKey ? "删除中..." : "确认删除"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="rounded-lg border border-zinc-200 px-2 py-1.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= 评论管理 ================= */}
      {tab === "comments" && (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
          {filteredComments.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              没有匹配的评论记录
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredComments.map((comment: AdminCommentItem) => {
                const delKey = `comment-del-${comment.id}`;
                return (
                  <div
                    key={comment.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <Avatar
                          name={comment.author_display_name}
                          color={comment.author_avatar_color}
                          size="sm"
                        />
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {comment.author_display_name}
                        </span>
                        <span>(@{comment.author_username})</span>
                        <span>·</span>
                        <RelativeTime date={comment.created_at} />
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200">
                        {comment.content}
                      </p>
                      <p className="text-xs text-zinc-500">
                        所属帖子：
                        <Link
                          href={`/posts/${comment.post_id}`}
                          className="text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {comment.post_title}
                        </Link>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {confirmDeleteKey === delKey ? (
                        <>
                          <button
                            type="button"
                            disabled={pendingKey === delKey}
                            onClick={() =>
                              runAction(delKey, () =>
                                adminDeleteCommentAction(comment.id, comment.post_id)
                              )
                            }
                            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                          >
                            {pendingKey === delKey ? "删除中..." : "确认删除"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="rounded-lg border border-zinc-200 px-2 py-1.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            取消
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ================= 版块管理 ================= */}
      {tab === "categories" && (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              新建版块
            </h2>

            {catFormState.error && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                {catFormState.error}
              </p>
            )}
            {catFormState.success && (
              <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                {catFormState.success}
              </p>
            )}

            <form ref={catFormRef} action={catFormAction} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  版块名称
                </label>
                <input
                  name="name"
                  type="text"
                  required
                  maxLength={30}
                  placeholder="例如：AI 编程"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  URL 标识 (slug)
                </label>
                <input
                  name="slug"
                  type="text"
                  required
                  pattern="[a-z0-9-]+"
                  placeholder="例如：ai-coding"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  版块简介
                </label>
                <input
                  name="description"
                  type="text"
                  maxLength={160}
                  placeholder="一句话介绍该版块的讨论主题"
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  排序权重（数字越小越靠前）
                </label>
                <input
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={data.categories.length + 1}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>

              <button
                type="submit"
                disabled={catFormPending}
                className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {catFormPending ? "创建中..." : "创建版块"}
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.categories.map((cat: AdminCategoryItem) => {
                const delKey = `cat-del-${cat.id}`;
                const saveKey = `cat-save-${cat.id}`;
                const isEditing = editingCatId === cat.id;

                if (isEditing) {
                  return (
                    <div key={cat.id} className="space-y-3 bg-slate-50/70 p-4 dark:bg-zinc-950/60">
                      <div className="grid gap-3 sm:grid-cols-[1fr_100px]">
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                            版块名称
                          </label>
                          <input
                            type="text"
                            value={catEditDraft.name}
                            maxLength={30}
                            onChange={(e) =>
                              setCatEditDraft((prev) => ({ ...prev, name: e.target.value }))
                            }
                            className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                            排序
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={catEditDraft.sortOrder}
                            onChange={(e) =>
                              setCatEditDraft((prev) => ({
                                ...prev,
                                sortOrder: Number(e.target.value) || 0,
                              }))
                            }
                            className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-zinc-500">
                          版块简介
                        </label>
                        <input
                          type="text"
                          value={catEditDraft.description}
                          maxLength={160}
                          onChange={(e) =>
                            setCatEditDraft((prev) => ({
                              ...prev,
                              description: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          <X className="h-3.5 w-3.5" />
                          取消
                        </button>
                        <button
                          type="button"
                          disabled={pendingKey === saveKey}
                          onClick={async () => {
                            await runAction(saveKey, () =>
                              adminUpdateCategoryAction(cat.id, catEditDraft)
                            );
                            setEditingCatId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {pendingKey === saveKey ? "保存中..." : "保存"}
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                          {cat.name}
                        </span>
                        <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          /{cat.slug}
                        </code>
                        <span className="text-xs text-zinc-500">
                          排序 #{cat.sort_order} · {cat.postCount} 篇帖子
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {cat.description || "暂无描述"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatEditDraft({
                            name: cat.name,
                            description: cat.description,
                            sortOrder: cat.sort_order,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        编辑
                      </button>

                      {cat.postCount > 0 ? (
                        <span className="text-xs text-zinc-400">
                          含帖子不可删
                        </span>
                      ) : confirmDeleteKey === delKey ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={pendingKey === delKey}
                            onClick={() =>
                              runAction(delKey, () =>
                                adminDeleteCategoryAction(cat.id)
                              )
                            }
                            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                          >
                            确认删除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="rounded-lg border border-zinc-200 px-2 py-1.5 text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(delKey)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          删除
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================= 成员管理 ================= */}
      {tab === "members" && (
        <section className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/80">
          {filteredMembers.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              没有匹配的注册成员
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredMembers.map((member: AdminMemberItem) => {
                const selectedRole = roleDrafts[member.id] ?? member.role;
                const roleChanged = selectedRole !== member.role;
                const roleKey = `member-role-${member.id}`;
                const roleMeta = ROLE_LABELS[member.role] ?? ROLE_LABELS.member;

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={member.display_name}
                        color={member.avatar_color}
                        size="md"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/users/${member.username}`}
                            className="text-sm font-semibold text-zinc-950 hover:text-indigo-600 dark:text-zinc-50 dark:hover:text-indigo-400"
                          >
                            {member.display_name}
                          </Link>
                          <span className="text-xs text-zinc-500">
                            @{member.username}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${roleMeta.cls}`}
                          >
                            {roleMeta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                          {member.postCount} 篇帖子 · {member.commentCount} 条评论 · 加入于{" "}
                          <RelativeTime date={member.created_at} />
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        aria-label={`修改 ${member.display_name} 的角色`}
                        value={selectedRole}
                        onChange={(e) =>
                          setRoleDrafts((prev) => ({
                            ...prev,
                            [member.id]: e.target.value,
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      >
                        <option value="member">普通成员 (member)</option>
                        <option value="moderator">版主 (moderator)</option>
                        <option value="admin">管理员 (admin)</option>
                      </select>

                      <button
                        type="button"
                        disabled={!roleChanged || pendingKey === roleKey}
                        onClick={() =>
                          runAction(roleKey, () =>
                            adminUpdateMemberRoleAction(member.id, selectedRole)
                          )
                        }
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {pendingKey === roleKey ? "保存中..." : "更新角色"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  title: string;
  value: number;
  sub: string;
  icon: typeof FileText;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/80">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {title}
        </span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
        {value}
      </p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{sub}</p>
    </div>
  );
}
