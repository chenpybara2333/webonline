# WebOnline 学习指南：吃透 Vercel + Supabase + Next.js 全栈开发

这份文档带你按「从浏览器到数据库」的顺序，结合本项目的真实源码理解现代全栈开发的每一个关键环节。

---

## 第 1 课：看懂环境变量与前后端边界

- 打开 `.env.example` 和 `src/lib/supabase/config.ts`。
- **核心概念**：在 Next.js 中，只有以 `NEXT_PUBLIC_` 开头的环境变量才会被打包进浏览器端代码。
- **为什么 `ANON_KEY` 可以公开？**
  - Supabase 的设计哲学是把安全防线放在 **PostgreSQL RLS（行级安全）**，而不是隐藏 API 地址。
  - `ANON_KEY`（新版控制台也叫 Publishable Key）只允许执行 RLS 明确放行的操作；真正拥有超级权限的 `service_role` 密钥**绝不能**放在 `NEXT_PUBLIC_` 中，也不要提交到 Git。

---

## 第 2 课：用户注册时，数据库里发生了什么？

沿着以下文件顺序阅读：
1. `src/app/register/page.tsx` — 注册表单界面（Client Component，使用 React `useActionState` 获取服务端返回的校验错误）。
2. `src/lib/actions/auth.ts` — `signUpAction`：使用 Zod 校验输入，调用 `supabase.auth.signUp()` 并把 `username` / `display_name` 写入 `options.data`。
3. `supabase/migrations/0001_initial_schema.sql` — 找到 `handle_new_user()` 函数与 `on_auth_user_created` 触发器：
   - Supabase 把账号密码存在系统隔离的 `auth.users` 表里；
   - 每当 `auth.users` 新增一行，触发器会自动往 `public.profiles` 插入一条对应的公开资料记录。
   - **好处**：业务表（`posts`、`comments`）只需要关联 `public.profiles`，绝不会误暴露用户的邮箱或密码哈希！

---

## 第 3 课：Cookie 会话如何在 SSR 中保持登录态？

阅读这 3 个文件，就能彻底明白 `@supabase/ssr`：
1. `src/lib/supabase/server.ts` — 在 Server Component / Server Action 中通过 `await cookies()` 读取请求 Cookie 并创建 Supabase 客户端。
2. `src/proxy.ts` — Next.js 16 的 Proxy（取代旧版 `middleware.ts`），在每个页面请求到达前调用 `supabase.auth.getUser()`，当 Access Token 临近过期时自动用 Refresh Token 换取新 Cookie 写回响应头。
3. `src/app/auth/callback/route.ts` — 当开启邮箱验证后，用户点击邮件里的验证链接回到这里，用 `exchangeCodeForSession(code)` 把一次性授权码换成登录态 Cookie。

---

## 第 4 课：理解 PostgreSQL RLS（Row Level Security）

打开 `supabase/migrations/0001_initial_schema.sql` 查看每个表的 `CREATE POLICY`：
- **思考题**：为什么我们在 `src/lib/actions/posts.ts` 里已经检查了 `user` 登录态，还要在 SQL 里写 `auth.uid() = author_id`？
- **答案**：应用层校验防止正常用户误操作，RLS 是数据库级别的最后防线——即便有人直接拿着 `ANON_KEY` 和自己的 JWT 调 Supabase REST API，也绝对删不掉别人的帖子！

### 动手实验（强烈推荐）
在 Supabase Dashboard 里注册 **两个账号**（账号 A 和账号 B）：
1. 用账号 A 发一篇帖子。
2. 退出登录，换账号 B 登录，打开这篇帖子：
   - 你可以点赞、发表评论；
   - 你看不到账号 A 帖子的编辑/删除按钮；
   - 你可以在 Supabase Dashboard → Table Editor 里直观看到 `profiles`、`posts`、`comments`、`post_likes` 表的实时数据变化！

---

## 第 5 课：Vercel 自动化部署与分支预览

1. 推送代码到 GitHub 的 `main` 分支 → Vercel 自动部署 **Production（生产环境）**。
2. 试着新建一个分支（例如 `git checkout -b feat/custom-banner`），改一行首页标题文案，推送并提交 PR：
   - Vercel 会自动为这个 PR 生成一个独立的 **Preview URL**；
   - 验证没问题后再把 PR 合并进 `main`，线上自动更新。
3. 在 Vercel Dashboard 的 **Logs / Runtime Logs** 中查看 Server Actions 执行日志，学会线上排错。
