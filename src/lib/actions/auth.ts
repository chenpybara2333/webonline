"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/config";

async function resolveRequestOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin && /^https?:\/\//.test(origin)) {
    return origin.replace(/\/+$/, "");
  }
  const forwardedHost = headerStore.get("x-forwarded-host");
  const host = forwardedHost ?? headerStore.get("host");
  if (host) {
    const proto =
      headerStore.get("x-forwarded-proto") ??
      (host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${proto}://${host}`.replace(/\/+$/, "");
  }
  return getSiteUrl();
}

export interface AuthActionState {
  error?: string;
  success?: string;
}

const signUpSchema = z.object({
  email: z.email("请输入有效的邮箱地址"),
  password: z.string().min(6, "密码至少需要 6 个字符").max(72, "密码过长"),
  username: z
    .string()
    .trim()
    .min(2, "用户名至少 2 个字符")
    .max(24, "用户名最多 24 个字符")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "用户名只能包含英文字母、数字、下划线或短横线"
    ),
  displayName: z
    .string()
    .trim()
    .min(1, "请输入昵称")
    .max(40, "昵称最多 40 个字符"),
});

const signInSchema = z.object({
  email: z.email("请输入有效的邮箱地址"),
  password: z.string().min(1, "请输入密码"),
  next: z.string().optional(),
});

function sanitizeNextPath(next?: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/";
  }
  return next;
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "尚未配置 Supabase，请先前往 /setup 页面完成数据库连接。",
    };
  }

  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
    displayName: formData.get("displayName"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "请检查注册表单内容",
    };
  }

  const { email, password, username, displayName } = parsed.data;

  // 检查用户名是否已被占用（提前给出友好提示）
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (existing) {
    return { error: "该用户名已被注册，请换一个用户名。" };
  }

  const origin = await resolveRequestOrigin();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        username: username.toLowerCase(),
        display_name: displayName,
      },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "该邮箱已注册，请直接登录。" };
    }
    return { error: `注册失败：${error.message}` };
  }

  // 如果 Supabase 开启了邮箱确认，session 会为 null，提示用户查收邮件
  if (!data.session) {
    return {
      success:
        "注册成功！验证邮件已发送至你的邮箱，请点击邮件中的确认链接后登录。（若想在本地跳过邮箱验证，可在 Supabase Authentication → Email 关闭 Confirm email）",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "尚未配置 Supabase，请先前往 /setup 页面完成数据库连接。",
    };
  }

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: (formData.get("next") as string | null) ?? undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "请检查邮箱和密码",
    };
  }

  const { email, password, next } = parsed.data;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return { error: "邮箱尚未验证，请先点击验证邮件中的链接后再登录。" };
    }
    if (error.message.toLowerCase().includes("invalid login credentials")) {
      return { error: "邮箱或密码不正确，请重试。" };
    }
    return { error: `登录失败：${error.message}` };
  }

  revalidatePath("/", "layout");
  redirect(sanitizeNextPath(next));
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}
