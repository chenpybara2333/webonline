import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "注册账号",
};

async function RegisterContent() {
  const { user } = await getCurrentUserWithProfile();
  if (user) {
    redirect("/");
  }

  return (
    <AuthForm mode="register" supabaseConfigured={isSupabaseConfigured()} />
  );
}

export default function RegisterPage() {
  return (
    <div className="py-6">
      <Suspense
        fallback={
          <div className="mx-auto h-[460px] max-w-md animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        }
      >
        <RegisterContent />
      </Suspense>
    </div>
  );
}
