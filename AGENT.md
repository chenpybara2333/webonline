# AGENT.md — WebOnline 社区论坛原型规划与协作指南

> 本文件面向 **人类学习者** 与 **AI 编程助手（Agent）**，定义了 **WebOnline** 社区论坛原型的学习目标、技术架构、数据模型、迭代路线图以及开发/部署规范。
>
> 注：Next.js 16 自动维护的框架规则位于 [AGENTS.md](./AGENTS.md)，开发时请一并遵守（特别是 `proxy.ts`、`cookies()` 异步化与 `cacheComponents` 的 `<Suspense>` 边界规范）。

---

## 1. 项目定位与学习目标

**WebOnline** 是一个基于 **Vercel + Next.js (App Router) + Supabase** 构建的全栈社区论坛原型，核心目标是：

1. **跑通完整现代全栈链路**：GitHub 代码托管 → Vercel 自动构建与预览部署 → Supabase 身份认证（Auth）+ PostgreSQL 数据库 + 行级安全策略（RLS）。
2. **掌握核心概念而非堆砌框架**：
   - Next.js 16 App Router：Server Components、Server Actions、Route Handlers、`proxy.ts` 会话刷新、Partial Prerendering（`cacheComponents` + `<Suspense>`）。
   - Supabase Auth（`@supabase/ssr`）：Cookie 会话在浏览器客户端、服务端组件、Server Actions 和 `proxy.ts` 中的同步机制。
   - PostgreSQL + RLS：外键关联、数据库触发器（注册后自动建 Profile）、用 RLS 策略在数据库层守住权限边界。
   - Vercel 工程化：环境变量隔离（Preview / Production）、Push 即部署、线上日志排查。
3. **渐进式迭代**：每个 Phase 都可独立验收、独立提交到 GitHub 并在 Vercel 线上验证。

---

## 2. 技术栈与架构边界

| 层级 | 选型 | 职责 |
| :--- | :--- | :--- |
| **前端与全栈框架** | Next.js 16.5 (App Router) + React 19 + TypeScript | 页面渲染（SSR/PPR）、表单提交（Server Actions）、路由回调 |
| **样式系统** | Tailwind CSS v4 + Lucide React | 响应式 UI、手动亮/暗色主题切换（`@custom-variant dark`）、移动端导航与图标系统 |
| **数据校验** | Zod v4 | Server Actions 服务端表单校验 |
| **身份认证** | Supabase Auth (`@supabase/ssr`) | 邮箱密码注册/登录/登出、Cookie 会话维持 |
| **数据库与实时推送** | Supabase PostgreSQL + Realtime | 持久化用户资料、版块、帖子、评论、点赞，RLS 控权与 Postgres Changes 实时同步 |
| **托管与 CI/CD** | GitHub + Vercel | 代码版本管理、PR 预览部署、主分支自动发布 |

### 核心架构原则

- **安全第一**：
  - 前端与常规服务端逻辑只使用 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY`（Publishable / Anon Key）。
  - **严禁** 将 `SUPABASE_SERVICE_ROLE_KEY` 暴露到客户端或提交到 Git 仓库。
  - **所有业务表必须开启 RLS**（Row Level Security），权限校验同时在应用层（UI/Server Action）和数据库层（RLS Policy）双重保障。
- **优雅降级（学习友好）**：
  - 未配置 `.env.local` 时，应用自动进入「演示预览模式」并引导访问 `/setup` 完成 Supabase 连接，不会因为缺环境变量直接白屏报错。
- **代码分层清晰**：
  - `src/lib/supabase/`：浏览器端 (`client.ts`)、服务端 (`server.ts`)、`proxy.ts` 会话刷新 (`proxy.ts`)、配置状态检测 (`config.ts`)。
  - `src/lib/forum/`：数据查询层 (`queries.ts`)、领域类型 (`types.ts`)、演示数据 (`demo-data.ts`)、格式化工具 (`format.ts`)。
  - `src/lib/actions/`：认证 (`auth.ts`)、发帖/改帖/删帖 (`posts.ts`)、评论 (`comments.ts`)、点赞 (`likes.ts`)、个人资料 (`profile.ts`) 的 Server Actions。
  - `src/components/`：按功能拆分的 UI 组件（导航栏、帖子卡片、评论区、点赞按钮、配置状态横幅等）。
  - `supabase/migrations/`：可重复执行的 SQL 迁移文件，作为数据库 Schema 的唯一真相源（Single Source of Truth）。

---

## 3. 目录结构规划

```text
webonline/
├── AGENT.md                          # 项目总规划、架构约束与 Agent 协作规范（本文件）
├── AGENTS.md                         # Next.js 16 框架级规则（由 next dev 维护）
├── README.md                         # 快速上手与部署入口
├── .env.example                      # 环境变量模板（可提交；.env.local 严禁提交）
├── docs/
│   └── LEARNING_GUIDE.md             # 结合本仓库源码的 Vercel + Supabase 学习路线
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql      # 表结构、索引、触发器、RLS 策略与初始版块
│   │   └── 0002_realtime_and_indexes.sql # 开启 comments Realtime 推送与分页/搜索索引
│   └── seed.sql                         # 可选示例数据说明
└── src/
    ├── proxy.ts                         # Next.js 16 Proxy：刷新 Supabase Auth Cookie
    ├── app/
    │   ├── layout.tsx                   # 根布局（防闪烁主题脚本 + 导航栏 + 页脚 + 演示模式提示）
    │   ├── page.tsx                     # 论坛首页（版块计数筛选、搜索、排序、分页、活跃成员侧栏）
    │   ├── globals.css                  # 全局样式与 Tailwind v4 亮/暗色主题变量
    │   ├── login/page.tsx               # 登录页
    │   ├── register/page.tsx            # 注册页（支持昵称/用户名）
    │   ├── auth/callback/route.ts       # Supabase 邮箱验证回调 Route Handler
    │   ├── posts/
    │   │   ├── new/page.tsx             # 发布新帖（需登录，含 Markdown 工具栏与实时预览）
    │   │   └── [id]/
    │   │       ├── page.tsx             # 帖子详情（Markdown 渲染 + 点赞 + 分享 + Realtime 评论区）
    │   │       └── edit/page.tsx        # 编辑帖子（仅作者）
    │   ├── profile/page.tsx             # 个人中心（资料编辑 + 我的帖子与评论）
    │   ├── users/[username]/page.tsx    # 用户公开主页
    │   └── setup/page.tsx               # Supabase & Vercel 配置检测与接入向导
    ├── components/                      # 复用 UI 组件
    │   ├── Navbar.tsx                   # 顶部导航（含 ThemeToggle、MobileNav 与 Suspense 鉴权）
    │   ├── ThemeToggle.tsx              # Light/Dark 亮暗色主题切换按钮
    │   ├── MobileNav.tsx                # 移动端折叠导航菜单
    │   ├── MarkdownContent.tsx          # 零依赖 XSS 安全 Markdown 渲染器
    │   ├── Pagination.tsx               # 服务端 URL 驱动分页条
    │   ├── RealtimeCommentsListener.tsx # Supabase Realtime 评论实时同步监听器
    │   ├── CopyLinkButton.tsx           # 帖子链接一键复制按钮
    │   └── ...                          # PostCard、PostForm、CommentSection、LikeButton 等
    └── lib/                             # Supabase 客户端、数据访问与 Server Actions
```

---

## 4. 数据库 Schema 与 RLS 设计

详见 [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql)：

1. **`public.profiles`**：与 `auth.users(id)` 一对一绑定。
   - 注册时由触发器 `on_auth_user_created` 自动插入记录，提取 `username` / `display_name`。
   - RLS：公开可读；仅本人可更新（`auth.uid() = id`）。
2. **`public.categories`**：论坛版块（默认预置：综合讨论、Vercel 部署、Supabase 实战、项目展示、问答求助）。
   - RLS：公开可读；默认禁止普通用户直接修改。
3. **`public.posts`**：帖子主体（`author_id`, `category_id`, `title`, `content`, `is_pinned`, `created_at`, `updated_at`）。
   - RLS：公开可读；登录用户可创建（`auth.uid() = author_id`）；仅作者可更新和删除。
4. **`public.comments`**：帖子评论（`post_id`, `author_id`, `content`, `created_at`）。
   - 级联删除：删除帖子时自动清理关联评论。
   - RLS：公开可读；登录用户可发表；仅作者可编辑/删除。
5. **`public.post_likes`**：帖子点赞（复合主键 `(post_id, user_id)` 防止重复点赞）。
   - RLS：公开可读；仅登录用户可为自己添加/取消点赞（`auth.uid() = user_id`）。

Phase 2 增量迁移详见 [`supabase/migrations/0002_realtime_and_indexes.sql`](./supabase/migrations/0002_realtime_and_indexes.sql)：
- 为 `public.comments` 开启 `REPLICA IDENTITY FULL` 并幂等加入 `supabase_realtime` Publication，使评论的新增/更新/删除均可按 `post_id` 实时推送。
- 新增 `comments_created_at_idx`、`profiles_created_at_idx`、`posts_category_pinned_created_idx`、`posts_title_lower_idx` 与全文搜索 GIN 索引 `posts_search_tsv_idx`，优化分页、活跃成员统计与关键词搜索性能。

Phase 3 管理后台安全迁移详见 [`supabase/migrations/0003_admin_rls_policies.sql`](./supabase/migrations/0003_admin_rls_policies.sql)：
- 新增 `public.is_admin()` 辅助函数与 `profiles_prevent_role_escalation` 触发器，禁止普通用户通过客户端直接篡改自己的 `role` 字段。
- 为 `admin` 角色开放跨用户管理 `posts`、`comments`、`categories`、`profiles` 的 RLS 策略；同时 `/admin` 后台优先使用服务端专用 `SUPABASE_SERVICE_ROLE_KEY`（受签名 `HttpOnly` Cookie 保护）执行全表管理操作。

---

## 5. 分阶段迭代路线图（Roadmap）

### Phase 1：MVP 论坛原型（当前阶段）
- [x] Next.js 16 + TypeScript + Tailwind v4 + Supabase SSR 基础工程搭建
- [x] `AGENT.md` 规划文档、`README.md` 与 `docs/LEARNING_GUIDE.md` 学习指南
- [x] 数据库 Schema + 触发器 + RLS 策略 SQL（`0001_initial_schema.sql`）
- [x] 账号系统：邮箱注册、登录、登出、邮箱验证回调、`proxy.ts` 会话刷新
- [x] 论坛核心功能：版块筛选、关键词搜索、发帖、帖子详情、编辑/删除帖子、发表/删除评论、点赞切换、个人资料维护
- [x] `/setup` 在线连通性检测页面（检测环境变量与数据表是否就绪）
- [x] 关联 GitHub 远程仓库并推送代码（`chenpybara2333/webonline`）
- [x] 连接 Supabase 项目并在 SQL Editor 执行 `0001_initial_schema.sql`（5 张表、默认版块与 RLS 写入拦截已实时验收通过）
- [x] 在 Vercel 导入 GitHub 仓库并配置环境变量完成首次上线

### Phase 2：社区体验增强（已完成核心功能）
- [x] 零依赖 XSS 安全 Markdown 渲染（`MarkdownContent.tsx`）与发帖编辑器快捷工具栏、字数统计、实时预览
- [x] 帖子分页（`Pagination.tsx`）、版块帖子计数徽章、置顶排序优化与右侧「活跃成员」卡片
- [x] Supabase Realtime 实时评论同步（`RealtimeCommentsListener.tsx`）、评论引用回复（`@username`）与分享链接（`CopyLinkButton.tsx`）
- [x] Light/Dark 手动主题切换（`ThemeToggle.tsx` + 防首屏闪烁脚本）与移动端导航抽屉（`MobileNav.tsx`）
- [x] 数据库 Realtime Publication 与分页/全文检索索引迁移脚本（`0002_realtime_and_indexes.sql`）
- [ ] 独立站内通知表与 `@提及` 未读提醒（后续扩展）

### Phase 3：多媒体与权限体系
- [x] 管理员后台（`/admin` 与 `/admin/login`，HMAC-SHA256 签名 `HttpOnly` Cookie 会话，支持数据概览、帖子置顶/删除、评论删除、版块新建/删除、成员角色 `member`/`moderator`/`admin` 切换与 `0003_admin_rls_policies.sql` 防提权迁移）
- [ ] Supabase Storage 头像上传与帖子图片上传（含 Storage RLS Bucket Policy）
- [ ] 第三方 OAuth 登录（GitHub 一键登录）

### Phase 4：生产级工程化
- [ ] Supabase CLI 本地开发与自动类型生成（`supabase gen types typescript`）
- [ ] 自动化测试（Vitest 单元测试 + Playwright E2E 登录/发帖主流程）
- [ ] Vercel Analytics、错误监控与数据库索引调优

---

## 6. Agent 开发与协作规范

所有参与本仓库开发的 AI Agent 必须遵守以下约定：

1. **先读文档再改动**：修改 Next.js 路由/缓存/Proxy 相关代码前，先查阅 `node_modules/next/dist/docs/`，禁止使用已废弃的 `middleware.ts` 或同步 `cookies()`。
2. **数据库变更必须落盘迁移文件**：任何表结构或 RLS 改动，都必须在 `supabase/migrations/` 下新增带序号的 SQL 文件，并在 `AGENT.md` 同步更新说明。
3. **表单与变更统一走 Server Actions + Zod**：所有写操作（注册、发帖、评论、点赞、改资料）必须在服务端校验输入并依赖 Supabase RLS 执行权限控制。
4. **每次改动完成前必须验证**：
   - `pnpm lint` 无错误
   - `pnpm exec tsc --noEmit` 类型检查通过
   - `pnpm build` 生产构建通过
5. **严禁泄露密钥**：不得将 `.env.local`、Supabase Service Role Key、个人 Token 写入代码或提交到 Git。
6. **Git 提交规范**：使用清晰语义化提交信息（如 `feat: add forum post detail and comments`、`docs: add AGENT.md project roadmap`），小步提交，方便在 Vercel 查看每次 Commit 的 Preview Deployment。
