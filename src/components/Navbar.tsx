import Link from "next/link";
import { Suspense } from "react";
import {
  MessageSquareText,
  PenSquare,
  ShieldCheck,
  SlidersHorizontal,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";
import { getAdminSession } from "@/lib/admin/auth";
import { signOutAction } from "@/lib/actions/auth";
import { Avatar } from "./Avatar";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";

async function NavbarAdminLink() {
  const adminSession = await getAdminSession();
  if (!adminSession) {
    return null;
  }

  return (
    <Link
      href="/admin"
      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-950"
    >
      <ShieldCheck className="h-3.5 w-3.5" />
      管理后台
    </Link>
  );
}

async function NavbarMobileNav() {
  const adminSession = await getAdminSession();
  return <MobileNav showAdmin={Boolean(adminSession)} />;
}

async function NavbarAuth() {
  const { user, profile } = await getCurrentUserWithProfile();

  if (!user) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        <Link
          href="/login"
          className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 sm:px-3 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          登录
        </Link>
        <Link
          href="/register"
          className="whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 sm:px-3.5"
        >
          注册账号
        </Link>
      </div>
    );
  }

  const displayName = profile?.display_name ?? user.email ?? "成员";

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/posts/new"
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500"
      >
        <PenSquare className="h-4 w-4" />
        <span>发新帖</span>
      </Link>

      <Link
        href="/profile"
        title="个人中心"
        className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-sm font-medium text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        <Avatar name={displayName} color={profile?.avatar_color} size="sm" />
        <span className="hidden max-w-[110px] truncate sm:inline">
          {displayName}
        </span>
        <UserIcon className="h-3.5 w-3.5 text-zinc-400 sm:hidden" />
      </Link>

      <form action={signOutAction}>
        <button
          type="submit"
          title="退出登录"
          className="inline-flex items-center gap-1 rounded-lg p-2 text-sm text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <LogOut className="h-4 w-4" />
          <span className="sr-only">退出登录</span>
        </button>
      </form>
    </div>
  );
}

function NavbarAuthFallback() {
  return (
    <div className="flex items-center gap-2">
      <div className="h-8 w-16 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-8 w-20 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <MessageSquareText className="h-4 w-4" />
            </span>
            <span className="text-base">WebOnline</span>
            <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 sm:inline-block dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              论坛原型
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
            >
              全部讨论
            </Link>
            <Link
              href="/setup"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              配置向导
            </Link>
            <Suspense fallback={null}>
              <NavbarAdminLink />
            </Suspense>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Suspense fallback={<NavbarAuthFallback />}>
            <NavbarAuth />
          </Suspense>
          <Suspense fallback={<div className="h-9 w-9 md:hidden" aria-hidden="true" />}>
            <NavbarMobileNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
