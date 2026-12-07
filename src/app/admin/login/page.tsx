import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminCredentials, getAdminSession } from "@/lib/admin/auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "管理员登录",
};

async function AdminLoginContent() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const { isUsingDefaultPassword } = getAdminCredentials();
  return <AdminLoginForm isUsingDefaultPassword={isUsingDefaultPassword} />;
}

export default function AdminLoginPage() {
  return (
    <div className="py-6">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-md animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        }
      >
        <AdminLoginContent />
      </Suspense>
    </div>
  );
}
