"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clearAdminSessionCookie,
  getAdminSession,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/admin/auth";
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface AdminLoginState {
  error?: string;
}

export interface AdminActionResult {
  error?: string;
  success?: string;
}

const loginSchema = z.object({
  username: z.string().trim().min(1, "请输入管理员账号"),
  password: z.string().min(1, "请输入管理员密码"),
});

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "版块名称不能为空")
    .max(30, "版块名称最多 30 个字符"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "版块标识至少 2 个字符")
    .max(32, "版块标识最多 32 个字符")
    .regex(/^[a-z0-9-]+$/, "版块标识只能包含小写英文字母、数字和短横线"),
  description: z.string().trim().max(160, "版块描述最多 160 个字符"),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

const updateCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "版块名称不能为空")
    .max(30, "版块名称最多 30 个字符"),
  description: z.string().trim().max(160, "版块描述最多 160 个字符"),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

const memberRoleSchema = z.enum(["member", "moderator", "admin"]);

const RLS_HINT =
  "写操作被 Supabase RLS 策略拦截：请在本地 .env.local 与 Vercel 环境变量中配置 SUPABASE_SERVICE_ROLE_KEY（Supabase Dashboard → Project Settings → API Keys 中的 Secret Key）即可启用完整后台读写权限。";

async function getAuthorizedAdminDb() {
  const session = await getAdminSession();
  if (!session) {
    return { error: "管理员会话已过期，请重新登录。" as string, supabase: null };
  }

  if (!isSupabaseConfigured()) {
    return {
      error: "当前处于演示预览模式，请先配置 Supabase 数据库后再执行管理写操作。",
      supabase: null,
    };
  }

  const adminClient = createSupabaseAdminClient();
  if (adminClient) {
    return { error: null, supabase: adminClient, usingServiceRole: true };
  }

  const fallbackClient = await createSupabaseServerClient();
  return {
    error: fallbackClient ? null : "无法初始化数据库连接。",
    supabase: fallbackClient,
    usingServiceRole: false,
  };
}

function formatWriteError(
  error: { code?: string; message?: string } | null,
  affectedCount?: number
): string {
  if (error) {
    if (error.code === "42501") {
      return RLS_HINT;
    }
    if (error.code === "23505") {
      return "存在重复的唯一标识（例如版块 slug 已被使用），请修改后重试。";
    }
    if (error.code === "23503") {
      return "该版块下仍有帖子，请先删除或移动关联帖子后再删除版块。";
    }
    return `操作失败：${error.message ?? "未知数据库错误"}`;
  }
  if (affectedCount === 0) {
    return isSupabaseAdminConfigured()
      ? "目标记录不存在或已被删除。"
      : RLS_HINT;
  }
  return "操作失败，请重试。";
}

function revalidateForumAndAdmin() {
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function adminLoginAction(
  _prevState: AdminLoginState,
  formData: FormData
): Promise<AdminLoginState> {
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "请填写完整的账号密码" };
  }

  const { username, password } = parsed.data;
  if (!verifyAdminCredentials(username, password)) {
    return { error: "管理员账号或密码错误，请重试。" };
  }

  await setAdminSessionCookie(username);
  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function adminLogoutAction() {
  await clearAdminSessionCookie();
  revalidatePath("/", "layout");
  redirect("/admin/login");
}

export async function adminTogglePinPostAction(
  postId: string,
  nextPinned: boolean
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const { data, error } = await supabase
    .from("posts")
    .update({ is_pinned: nextPinned })
    .eq("id", postId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  revalidatePath(`/posts/${postId}`);
  return { success: nextPinned ? "帖子已置顶。" : "已取消帖子置顶。" };
}

export async function adminDeletePostAction(
  postId: string
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const { data, error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  return { success: "帖子及其关联评论已删除。" };
}

export async function adminDeleteCommentAction(
  commentId: string,
  postId?: string
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  if (postId) {
    revalidatePath(`/posts/${postId}`);
  }
  return { success: "评论已删除。" };
}

export async function adminCreateCategoryAction(
  _prevState: AdminActionResult,
  formData: FormData
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") ?? 10,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "版块参数校验失败" };
  }

  const { name, slug, description, sortOrder } = parsed.data;
  const { data, error } = await supabase
    .from("categories")
    .insert({
      name,
      slug,
      description,
      sort_order: sortOrder,
    })
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  return { success: `版块「${name}」已创建。` };
}

export async function adminMovePostCategoryAction(
  postId: string,
  categoryId: number
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: "无效的目标版块。" };
  }

  const { data, error } = await supabase
    .from("posts")
    .update({ category_id: categoryId })
    .eq("id", postId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  revalidatePath(`/posts/${postId}`);
  return { success: "帖子所属版块已更新。" };
}

export async function adminUpdateCategoryAction(
  categoryId: number,
  input: { name: string; description: string; sortOrder: number }
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "版块参数校验失败" };
  }

  const { name, description, sortOrder } = parsed.data;
  const { data, error } = await supabase
    .from("categories")
    .update({
      name,
      description,
      sort_order: sortOrder,
    })
    .eq("id", categoryId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  return { success: `版块「${name}」已更新。` };
}

export async function adminDeleteCategoryAction(
  categoryId: number
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  return { success: "版块已删除。" };
}

export async function adminUpdateMemberRoleAction(
  profileId: string,
  role: string
): Promise<AdminActionResult> {
  const { error: authError, supabase } = await getAuthorizedAdminDb();
  if (authError || !supabase) {
    return { error: authError ?? "无权操作" };
  }

  const parsed = memberRoleSchema.safeParse(role);
  if (!parsed.success) {
    return { error: "无效的角色类型。" };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ role: parsed.data })
    .eq("id", profileId)
    .select("id");

  if (error || !data || data.length === 0) {
    return { error: formatWriteError(error, data?.length ?? 0) };
  }

  revalidateForumAndAdmin();
  return { success: `成员角色已更新为 ${parsed.data}。` };
}
