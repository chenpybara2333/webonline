import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { getAdminDashboardData } from "@/lib/admin/queries";
import {
  AdminDashboardClient,
  type AdminTab,
} from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "管理员控制台",
};

const VALID_TABS = new Set<AdminTab>([
  "overview",
  "posts",
  "comments",
  "categories",
  "members",
]);

interface AdminPageSearchParams {
  tab?: string;
}

async function AdminPageContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<AdminPageSearchParams>;
}) {
  const [session, sp] = await Promise.all([
    getAdminSession(),
    searchParamsPromise,
  ]);

  if (!session) {
    redirect("/admin/login");
  }

  const initialTab: AdminTab =
    sp.tab && VALID_TABS.has(sp.tab as AdminTab)
      ? (sp.tab as AdminTab)
      : "overview";

  const data = await getAdminDashboardData();

  return (
    <AdminDashboardClient
      adminUsername={session.username}
      initialTab={initialTab}
      data={data}
    />
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<AdminPageSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-24 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-28 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          </div>
        </div>
      }
    >
      <AdminPageContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
