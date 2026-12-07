"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  signInAction,
  signUpAction,
  type AuthActionState,
} from "@/lib/actions/auth";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  initialError?: string;
  supabaseConfigured: boolean;
}

export function AuthForm({
  mode,
  nextPath,
  initialError,
  supabaseConfigured,
}: AuthFormProps) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, isPending] = useActionState<
    AuthActionState,
    FormData
  >(action, { error: initialError });

  const isRegister = mode === "register";

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
        {isRegister ? "注册 WebOnline 账号" : "登录 WebOnline"}
      </h1>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
        {isRegister
          ? "使用 Supabase Auth 注册账号，触发器将自动为你建立社区资料。"
          : "欢迎回来，输入注册时的邮箱和密码继续参与讨论。"}
      </p>

      {!supabaseConfigured && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          尚未配置 Supabase 环境变量。请先前往{" "}
          <Link href="/setup" className="font-semibold underline">
            配置向导
          </Link>{" "}
          完成数据库接入后再注册/登录。
        </div>
      )}

      {state.error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <form action={formAction} className="mt-6 space-y-4">
        {nextPath && <input type="hidden" name="next" value={nextPath} />}

        {isRegister && (
          <>
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                用户名（唯一 ID）
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                minLength={2}
                maxLength={24}
                pattern="[a-zA-Z0-9_-]+"
                placeholder="例如：alex_dev"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <p className="mt-1 text-xs text-zinc-500">
                仅支持英文字母、数字、下划线和短横线，将用于个人主页 URL。
              </p>
            </div>

            <div>
              <label
                htmlFor="displayName"
                className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                社区昵称
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                required
                minLength={1}
                maxLength={40}
                placeholder="例如：小明同学"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            邮箱地址
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            密码
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={isRegister ? "至少 6 位字符" : "请输入密码"}
            className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <button
          type="submit"
          disabled={isPending || !supabaseConfigured}
          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? isRegister
              ? "正在创建账号..."
              : "正在登录..."
            : isRegister
              ? "立即注册"
              : "登录"}
        </button>
      </form>

      <div className="mt-6 border-t border-zinc-100 pt-4 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        {isRegister ? (
          <>
            已经有账号了？{" "}
            <Link
              href="/login"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              直接登录
            </Link>
          </>
        ) : (
          <>
            还没有账号？{" "}
            <Link
              href="/register"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              免费注册
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
