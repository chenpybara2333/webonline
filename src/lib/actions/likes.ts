"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserWithProfile } from "@/lib/forum/queries";

export async function toggleLikeAction(postId: string): Promise<{
  liked?: boolean;
  error?: string;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "演示模式暂不支持点赞，请先连接 Supabase。" };
  }

  const { user, profile } = await getCurrentUserWithProfile();
  if (!user || !profile) {
    return { error: "请先登录后再点赞。" };
  }

  const { data: existing } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", user.id);

    if (error) {
      return { error: `取消点赞失败：${error.message}` };
    }

    revalidatePath("/");
    revalidatePath(`/posts/${postId}`);
    return { liked: false };
  }

  const { error } = await supabase.from("post_likes").insert({
    post_id: postId,
    user_id: user.id,
  });

  if (error) {
    return { error: `点赞失败：${error.message}` };
  }

  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  return { liked: true };
}
