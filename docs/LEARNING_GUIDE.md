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

---

## 第 6 课：Supabase Realtime 与安全 Markdown 渲染

Phase 2 引入了现代社区最常见的两项实战能力：**实时评论推送**与**安全的 Markdown 渲染**。建议对照以下源码理解设计思路：

### 1. Supabase Realtime（Postgres Changes）如何实时同步评论？
- **数据库侧**（`supabase/migrations/0002_realtime_and_indexes.sql`）：
  - 使用幂等的 `do $$ ... exception when duplicate_object ... end $$;` 将 `public.comments` 加入 `supabase_realtime` Publication，并设置 `REPLICA IDENTITY FULL`（保证删除评论时也能带上 `post_id` 供过滤器匹配）。
- **浏览器侧**（`src/components/RealtimeCommentsListener.tsx`）：
  - 通过 `createSupabaseBrowserClient()` 建立 WebSocket 频道，订阅 `postgres_changes` 并设置 `filter: post_id=eq.${postId}`，只接收当前帖子的变更。
  - 收到远程事件后调用 `router.refresh()` 让 Next.js 刷新当前 Server Component 数据；组件卸载时务必调用 `supabase.removeChannel(channel)` 释放连接。
  - **安全边界**：Realtime 同样受 PostgreSQL RLS 的 `SELECT` 策略约束，不会把无权访问的行推送到客户端。

### 2. 零依赖 XSS 安全 Markdown 渲染
- 打开 `src/components/MarkdownContent.tsx`：
  - **绝不使用 `dangerouslySetInnerHTML`**：直接把标题、粗斜体、行内代码、代码块、引用块、列表和链接解析为 React 元素树，依托 React 原生文本转义杜绝 `<script>` 与 HTML 属性注入。
  - **链接协议白名单**：仅放行 `http://`、`https://` 和站内相对路径 `/`，自动拦截 `javascript:`、`data:` 等危险伪协议。
- 打开 `src/components/PostForm.tsx` 与 `src/components/CommentSection.tsx`，观察编辑器快捷工具栏、实时预览与 `@username` 引用回复如何复用同一个 `<MarkdownContent />` 组件。

### 动手实验
1. 在 Supabase SQL Editor 执行 `supabase/migrations/0002_realtime_and_indexes.sql`。
2. 同时用两个浏览器窗口打开同一篇帖子详情页，确认评论区标题旁出现「实时同步」状态指示。
3. 在窗口 A 发布一条包含代码块和引用语法的 Markdown 评论，观察窗口 B 无需手动刷新即自动渲染新评论，并尝试点击顶部太阳/月亮图标验证明暗主题无闪烁切换。
