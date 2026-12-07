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

const passwordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, "新密码至少需要 6 个字符")
      .max(72, "新密码不能超过 72 个字符"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "两次输入的新密码不一致",
  });

export async function updatePasswordAction(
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

  const parsed = passwordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "密码格式不正确" };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });

  if (error) {
    return { error: `修改密码失败：${error.message}` };
  }

  return { success: "登录密码已更新！" };
}
