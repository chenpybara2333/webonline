import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

/**
 * 仅在服务端使用的 Supabase 管理端密钥读取。
 * 同时兼容新版 Supabase Dashboard 的 SUPABASE_SECRET_KEY (sb_secret_...)
 * 与传统 SUPABASE_SERVICE_ROLE_KEY。
 * 严禁在任何 "use client" 组件中导入本文件！
 */
function getServiceRoleKey(): string | null {
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    ""
  ).trim();

  if (!key || key.includes("your-supabase-service-role")) {
    return null;
  }
  return key;
}

export function isSupabaseAdminConfigured(): boolean {
  return getSupabaseConfig() !== null && getServiceRoleKey() !== null;
}

/**
 * 创建具备完整后台读写权限（绕过 RLS）的服务端 Supabase 客户端。
 * 调用前必须先通过 requireAdminSession() 校验管理员会话！
 */
export function createSupabaseAdminClient() {
  const config = getSupabaseConfig();
  const serviceRoleKey = getServiceRoleKey();
  if (!config || !serviceRoleKey) {
    return null;
  }

  return createClient(config.url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
