import type { Metadata } from "next";
import fs from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import {
  CheckCircle2,
  Database,
  GitBranch,
  Globe,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { runSetupDiagnostics } from "@/lib/forum/queries";
import { CopySqlButton } from "@/components/CopySqlButton";

export const metadata: Metadata = {
  title: "配置检测与部署向导",
};

async function readMigrationSql(): Promise<string> {
  try {
    const filePath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "0001_initial_schema.sql"
    );
    return await fs.readFile(filePath, "utf8");
  } catch {
    return "-- 请查看仓库中的 supabase/migrations/0001_initial_schema.sql";
  }
}

async function SetupDiagnosticsPanel() {
  const [diag, migrationSql] = await Promise.all([
    runSetupDiagnostics(),
    readMigrationSql(),
  ]);

  return (
    <div className="space-y-6">
      {/* 实时诊断卡片 */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              实时环境连通性检测
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              diag.envConfigured && diag.allTablesReady
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            }`}
          >
            {diag.envConfigured && diag.allTablesReady
              ? "全部就绪 · 可注册发帖"
              : "待完成配置"}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center gap-2 text-sm font-medium">
              {diag.envConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-500" />
              )}
              <span>1. Supabase 环境变量</span>
            </div>
            <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              {diag.envConfigured
                ? `已连接到：${diag.supabaseUrlHost}`
                : "未检测到 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY"}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center gap-2 text-sm font-medium">
              {diag.allTablesReady ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-500" />
              )}
              <span>2. PostgreSQL 核心数据表</span>
            </div>
            <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              {diag.allTablesReady
                ? "5 张业务表（profiles/categories/posts/comments/post_likes）均已就绪"
                : diag.envConfigured
                  ? "部分数据表尚未创建，请在 Supabase SQL Editor 执行下方脚本"
                  : "配置环境变量后自动检测表结构"}
            </p>
          </div>
        </div>

        {diag.tables.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-5">
            {diag.tables.map((item) => (
              <div
                key={item.table}
                className={`rounded-xl border px-3 py-2.5 text-xs ${
                  item.ok
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
                    : "border-rose-200 bg-rose-50/60 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
                }`}
              >
                <div className="font-mono font-semibold">{item.table}</div>
                <div className="mt-0.5 opacity-85">
                  {item.ok ? `${item.count ?? 0} 行记录` : "未就绪"}
                </div>
              </div>
            ))}
          </div>
        )}

        {diag.envConfigured && diag.allTablesReady && (
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <Link
              href={diag.currentUserEmail ? "/posts/new" : "/register"}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              {diag.currentUserEmail ? "立即发布一篇帖子" : "去注册第一个账号"}
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
            >
              返回论坛首页
            </Link>
          </div>
        )}
      </section>

      {/* 步骤一：Supabase 建表 SQL */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
              步骤 1：在 Supabase 执行初始化 SQL（含触发器与 RLS 策略）
            </h2>
          </div>
          <CopySqlButton text={migrationSql} />
        </div>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          打开 Supabase Dashboard → 左侧 <strong>SQL Editor</strong> →{" "}
          <strong>New query</strong>，粘贴下方脚本并点击 <strong>Run</strong>。
        </p>
        <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 dark:border-zinc-800">
          <code>{migrationSql}</code>
        </pre>
      </section>

      {/* 步骤二：环境变量 */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            步骤 2：填写本地 .env.local 与 Vercel 环境变量
          </h2>
        </div>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          在 Supabase Dashboard → <strong>Project Settings → API</strong> 复制
          Project URL 与 Publishable / Anon Key，填入项目根目录的{" "}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
            .env.local
          </code>{" "}
          （参考{" "}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
            .env.example
          </code>
          ），保存后重启 <code className="font-mono text-xs">pnpm dev</code>。
        </p>
        <pre className="mt-3 overflow-auto rounded-xl bg-zinc-950 p-4 font-mono text-xs text-zinc-100">
          <code>{`NEXT_PUBLIC_SUPABASE_URL=https://你的项目ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon_or_publishable_key
NEXT_PUBLIC_SITE_URL=${diag.siteUrl}`}</code>
        </pre>
      </section>

      {/* 步骤三：GitHub + Vercel */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            步骤 3：推送 GitHub 并在 Vercel 一键上线
          </h2>
        </div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
          <li>
            在 GitHub 新建仓库后，将本地代码关联并推送到{" "}
            <code className="font-mono text-xs">origin/main</code>。
          </li>
          <li>
            打开{" "}
            <strong className="text-zinc-900 dark:text-zinc-100">
              vercel.com/new
            </strong>
            ，导入你的 GitHub 仓库，并在 Environment Variables 中填入相同的 3 个环境变量。
          </li>
          <li>
            如需启用邮箱验证，记得在 Supabase{" "}
            <strong>Authentication → URL Configuration</strong> 把{" "}
            <code className="font-mono text-xs">
              https://你的域名.vercel.app/auth/callback
            </code>{" "}
            加入 Redirect URLs。
          </li>
        </ol>
      </section>
    </div>
  );
}

export default function SetupPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
          Supabase & Vercel 配置向导
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          实时检测数据库连接状态，一步步跑通全栈论坛的本地开发与云端部署。
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-64 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          </div>
        }
      >
        <SetupDiagnosticsPanel />
      </Suspense>
    </div>
  );
}
