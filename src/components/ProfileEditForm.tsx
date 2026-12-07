"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { Profile } from "@/lib/forum/types";
import { AVATAR_COLOR_OPTIONS } from "@/lib/forum/format";
import {
  updateProfileAction,
  type ProfileActionState,
} from "@/lib/actions/profile";
import { Avatar } from "./Avatar";

interface ProfileEditFormProps {
  profile: Profile;
}

export function ProfileEditForm({ profile }: ProfileEditFormProps) {
  const [state, formAction, isPending] = useActionState<
    ProfileActionState,
    FormData
  >(updateProfileAction, {});
  const [selectedColor, setSelectedColor] = useState(
    profile.avatar_color || "indigo"
  );
  const [previewName, setPreviewName] = useState(profile.display_name);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="flex items-center gap-4">
        <Avatar name={previewName} color={selectedColor} size="lg" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
            头像主题色
          </p>
          <div className="flex flex-wrap gap-2">
            {AVATAR_COLOR_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedColor === option.value
                    ? `${option.bgClass} ring-2 ring-offset-2 dark:ring-offset-zinc-900 ${option.ringClass}`
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="avatarColor"
                  value={option.value}
                  checked={selectedColor === option.value}
                  onChange={() => setSelectedColor(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="displayName"
            className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            社区昵称
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            required
            maxLength={40}
            value={previewName}
            onChange={(e) => setPreviewName(e.target.value)}
            className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="username"
            className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
          >
            用户名（URL 标识）
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            minLength={2}
            maxLength={24}
            pattern="[a-zA-Z0-9_-]+"
            defaultValue={profile.username}
            className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="bio"
          className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200"
        >
          个人简介
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={240}
          defaultValue={profile.bio}
          placeholder="介绍一下你正在学习的技术栈或项目吧..."
          className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
        >
          {isPending ? "保存中..." : "保存资料"}
        </button>
      </div>
    </form>
  );
}
