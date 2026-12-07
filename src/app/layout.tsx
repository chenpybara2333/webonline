import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "WebOnline — Vercel + Supabase 全栈论坛原型",
    template: "%s · WebOnline",
  },
  description:
    "基于 Next.js 16、Supabase Auth & PostgreSQL (RLS) 和 Vercel 构建的全栈社区论坛学习原型。",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("webonline-theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-slate-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
        <DemoModeBanner />
        <Navbar />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>

        <footer className="border-t border-zinc-200/80 bg-white/70 py-6 text-xs text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-950/70 dark:text-zinc-400">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <p>
              WebOnline · 基于 Next.js 16 + Supabase + Vercel 的全栈学习原型
            </p>
            <div className="flex items-center gap-4">
              <Link href="/setup" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                环境配置向导
              </Link>
              <Link href="/posts/new" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                发布讨论
              </Link>
              <Link href="/admin" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                管理后台
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
