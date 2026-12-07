"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";

export interface PostFormState {
  error?: string;
}

const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "标题至少需要 3 个字符")
    .max(120, "标题最多 120 个字符"),
  categoryId: z.coerce.number().int().positive("请选择一个版块"),
  content: z
    .string()
    .trim()
    .min(5, "正文内容至少需要 5 个字符")
    .max(10000, "正文内容不能超过 10000 字"),
});

export async function createPostAction(
  _prevState: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "尚未连接 Supabase，请先在 /setup 完成配置。" };
  }

  const { user, profile } = await getCurrentUserWithProfile();
  if (!user || !profile) {
    return { error: "请先登录后再发帖。" };
  }

  const parsed = postSchema.safeParse({
    title: formData.get("title"),
    categoryId: formData.get("categoryId"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "发帖内容校验失败" };
  }

  const { title, categoryId, content } = parsed.data;

  const { data, error } = await supabase
    .from("posts")
    .insert({
      author_id: user.id,
      category_id: categoryId,
      title,
      content,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return {
      error: `发布失败：${error?.message ?? "请确认已执行数据库迁移脚本"}`,
    };
  }

  revalidatePath("/");
  redirect(`/posts/${data.id}`);
}

export async function updatePostAction(
  postId: string,
  _prevState: PostFormState,
  formData: FormData
): Promise<PostFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "尚未连接 Supabase。" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "请先登录。" };
  }

  const parsed = postSchema.safeParse({
    title: formData.get("title"),
    categoryId: formData.get("categoryId"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "内容校验失败" };
  }

  const { title, categoryId, content } = parsed.data;

  const { error } = await supabase
    .from("posts")
    .update({
      title,
      category_id: categoryId,
      content,
    })
    .eq("id", postId)
    .eq("author_id", user.id);

  if (error) {
    return { error: `更新失败：${error.message}` };
  }

  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  redirect(`/posts/${postId}`);
}

export async function deletePostAction(
  postId: string
): Promise<{ error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "演示模式不支持删除操作。" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "请先登录。" };
  }

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id);

  if (error) {
    return { error: `删除失败：${error.message}` };
  }

  revalidatePath("/");
  redirect("/");
}
