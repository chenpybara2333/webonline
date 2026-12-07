"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";

export interface CommentActionState {
  error?: string;
  successId?: string;
}

const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "评论内容不能为空")
    .max(3000, "评论内容不能超过 3000 字"),
});

export async function createCommentAction(
  postId: string,
  _prevState: CommentActionState,
  formData: FormData
): Promise<CommentActionState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "演示模式暂不支持发表评论，请先前往 /setup 连接 Supabase。" };
  }

  const { user, profile } = await getCurrentUserWithProfile();
  if (!user || !profile) {
    return { error: "请先登录后再发表评论。" };
  }

  const parsed = commentSchema.safeParse({
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "评论校验失败" };
  }

  const { data, error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      author_id: user.id,
      content: parsed.data.content,
    })
    .select("id")
    .single<{ id: string }>();

  if (error) {
    return { error: `发表评论失败：${error.message}` };
  }

  revalidatePath(`/posts/${postId}`);
  revalidatePath("/");
  return { successId: data?.id ?? String(Date.now()) };
}

export async function updateCommentAction(
  commentId: string,
  postId: string,
  content: string
): Promise<{ error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "演示模式不支持编辑操作。" };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "请先登录。" };
  }

  const parsed = commentSchema.safeParse({ content });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "评论校验失败" };
  }

  const { error } = await supabase
    .from("comments")
    .update({ content: parsed.data.content })
    .eq("id", commentId)
    .eq("author_id", user.id);

  if (error) {
    return { error: `更新评论失败：${error.message}` };
  }

  revalidatePath(`/posts/${postId}`);
  return {};
}

export async function deleteCommentAction(
  commentId: string,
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
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("author_id", user.id);

  if (error) {
    return { error: `删除评论失败：${error.message}` };
  }

  revalidatePath(`/posts/${postId}`);
  revalidatePath("/");
  return {};
}
