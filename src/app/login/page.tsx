import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "登录",
};

interface LoginSearchParams {
  next?: string;
  error?: string;
}

async function LoginContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<LoginSearchParams>;
}) {
  const [{ user }, sp] = await Promise.all([
    getCurrentUserWithProfile(),
    searchParamsPromise,
  ]);

  if (user) {
    redirect("/");
  }

  return (
    <AuthForm
      mode="login"
      nextPath={sp.next}
      initialError={sp.error}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <div className="py-6">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-md animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        }
      >
        <LoginContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}
