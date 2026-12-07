import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";

/**
 * 创建服务端 Supabase 客户端（适用于 Server Components、Server Actions 与 Route Handlers）。
 * 注意：Next.js 16 中 cookies() 是异步函数，必须使用 await。
 */
export async function createSupabaseServerClient() {
  const config = getSupabaseConfig();
  if (!config) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // 在纯 Server Component 渲染阶段无法直接写回 Set-Cookie，
          // 会话刷新由 src/proxy.ts 统一负责，此处安全忽略即可。
        }
      },
    },
  });
}
