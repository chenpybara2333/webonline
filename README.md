# WebOnline — Vercel + Supabase 全栈论坛学习原型

一个基于 **Next.js 16 (App Router) + Supabase (Auth + PostgreSQL + RLS) + Vercel** 构建的现代社区论坛原型，专为动手学习全栈开发、数据库权限设计、GitHub 协作与 Vercel 自动化部署而设计。

> 完整项目规划、架构约定与迭代路线图请查看 **[AGENT.md](./AGENT.md)**。
> 结合源码的逐步学习手册请查看 **[docs/LEARNING_GUIDE.md](./docs/LEARNING_GUIDE.md)**。

---

## 核心功能

- **用户系统（Supabase Auth）**：邮箱密码注册、登录、登出、Cookie 会话自动刷新（Next.js 16 `proxy.ts`）、邮箱验证回调（`/auth/callback`）。
- **自动资料同步（Postgres Trigger）**：用户注册后，数据库触发器自动在 `public.profiles` 生成用户资料，支持在 `/profile` 自定义昵称、用户名、简介与头像配色。
- **论坛主流程（PostgreSQL + RLS）**：
  - 首页版块筛选、关键词搜索、排序（最新 / 最热）
  - 发布新帖、编辑帖子、删除帖子（仅作者）
  - 帖子评论、删除自己的评论
  - 点赞 / 取消点赞（复合主键防重复）
- **配置检测与学习向导（`/setup`）**：
  - 未配置环境变量时自动进入「演示预览模式」，不会报错崩溃
  - 配置 `.env.local` 后，访问 `/setup` 可一键检测 Supabase 连通性与 5 张核心数据表是否已建好

---

## 5 分钟快速接入（本地 + Supabase + Vercel）

### 1. 安装依赖并启动本地预览

```bash
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可看到演示预览界面，点击导航栏的 **「配置向导」** (`/setup`) 查看实时连接状态。

### 2. 初始化 Supabase 数据库

1. 登录 [Supabase Dashboard](https://supabase.com/dashboard) 创建一个新项目（记好数据库密码）。
2. 在左侧菜单打开 **SQL Editor** → **New query**。
3. 复制本仓库的 [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql) 全部内容并点击 **Run**。
4. （可选，方便本地快速测试注册）在 **Authentication → Providers → Email** 中，可暂时关闭 **Confirm email**，这样注册后无需收邮件即可直接登录发帖；上线生产环境建议重新开启并配置 Redirect URL。

### 3. 配置本地环境变量

复制 `.env.example` 为 `.env.local`：

```bash
cp .env.example .env.local
```

在 Supabase Dashboard 的 **Project Settings → API** 中复制项目 URL 和 Publishable/Anon Key 填入 `.env.local`：

```env
NEXT_PUBLIC_SUPABASE_URL=https://你的项目ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的anon_or_publishable_key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

重启 `pnpm dev`，刷新 `/setup` 看到所有检查项变为绿色后，即可注册第一个账号并开始发帖！

### 4. 推送到 GitHub 并部署到 Vercel

1. 在 GitHub 创建仓库（例如 `webonline`），绑定远程并推送：
   ```bash
   git remote add origin git@github.com:<你的用户名>/webonline.git
   git push -u origin main
   ```
2. 登录 [Vercel](https://vercel.com/new)，选择刚创建的 GitHub 仓库。
3. 在 **Environment Variables** 中添加与 `.env.local` 同名的 3 个变量（其中 `NEXT_PUBLIC_SITE_URL` 填你的 Vercel 域名，如 `https://webonline.vercel.app`）。
4. 点击 **Deploy**。之后每次 `git push`，Vercel 都会自动构建发布！
5. 如果开启了 Supabase 邮箱验证，记得在 Supabase **Authentication → URL Configuration** 中把 `https://你的域名.vercel.app/auth/callback` 加入 **Redirect URLs**。

---

## 常用开发命令

```bash
pnpm dev                # 启动本地开发服务器 (http://localhost:3000)
pnpm lint               # 运行 ESLint 检查
pnpm exec tsc --noEmit  # TypeScript 类型检查
pnpm build              # 生产构建验证
```
