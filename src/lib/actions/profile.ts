"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ProfileActionState {
  error?: string;
  success?: string;
}

const profileSchema = z.object({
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
    .min(1, "昵称不能为空")
    .max(40, "昵称最多 40 个字符"),
  bio: z.string().trim().max(240, "个人简介最多 240 个字符"),
  avatarColor: z.enum(["indigo", "emerald", "amber", "rose", "sky", "violet"]),
});

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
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

  const parsed = profileSchema.safeParse({
    username: formData.get("username"),
    displayName: formData.get("displayName"),
    bio: formData.get("bio") ?? "",
    avatarColor: formData.get("avatarColor") ?? "indigo",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "资料校验失败" };
  }

  const { username, displayName, bio, avatarColor } = parsed.data;

  const { error } = await supabase
    .from("profiles")
    .update({
      username: username.toLowerCase(),
      display_name: displayName,
      bio,
      avatar_color: avatarColor,
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "该用户名已被其他成员占用，请换一个。" };
    }
    return { error: `保存失败：${error.message}` };
  }

  revalidatePath("/", "layout");
  revalidatePath("/profile");
  return { success: "个人资料已更新！" };
}
