import type { Category, CommunityStats, ForumPost, PostComment, Profile } from "./types";

export const DEMO_CATEGORIES: Category[] = [
  {
    id: 1,
    slug: "general",
    name: "综合讨论",
    description: "自由交流开发心得、产品想法与社区日常",
    sort_order: 1,
  },
  {
    id: 2,
    slug: "vercel",
    name: "Vercel 部署",
    description: "Next.js、Serverless、Preview 部署与性能优化",
    sort_order: 2,
  },
  {
    id: 3,
    slug: "supabase",
    name: "Supabase 实战",
    description: "PostgreSQL、Auth 认证、RLS 权限策略与触发器",
    sort_order: 3,
  },
  {
    id: 4,
    slug: "showcase",
    name: "项目展示",
    description: "分享你的原型作品、Demo 链接与架构复盘",
    sort_order: 4,
  },
  {
    id: 5,
    slug: "qna",
    name: "问答求助",
    description: "遇到报错、设计困惑？发帖一起排坑",
    sort_order: 5,
  },
];

export const DEMO_PROFILES: Profile[] = [
  {
    id: "demo-user-1",
    username: "webonline_guide",
    display_name: "WebOnline 向导",
    bio: "Vercel + Supabase 全栈学习社区演示账号",
    avatar_color: "indigo",
    role: "admin",
    created_at: "2026-12-01T08:00:00.000Z",
  },
  {
    id: "demo-user-2",
    username: "postgres_learner",
    display_name: "数据库探索者",
    bio: "正在研究 PostgreSQL 触发器与 RLS 策略",
    avatar_color: "emerald",
    role: "member",
    created_at: "2026-12-03T10:30:00.000Z",
  },
];

export const DEMO_POSTS: ForumPost[] = [
  {
    id: "demo-post-1",
    title: "欢迎来到 WebOnline 论坛原型！（当前为演示数据）",
    content:
      "你现在看到的是未连接 Supabase 时的「演示预览模式」。\n\n点击顶部导航栏的「配置向导」，只需 3 步就能接入你自己的 Supabase 数据库与账号系统：\n1. 在 Supabase SQL Editor 执行 supabase/migrations/0001_initial_schema.sql\n2. 在 .env.local 填入 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY\n3. 重启开发服务器，注册第一个真实账号并发布你的第一篇帖子！\n\n随后把代码推送到 GitHub 并在 Vercel 导入仓库，即可体验自动部署与 PR 预览环境。",
    is_pinned: true,
    created_at: "2026-12-06T09:00:00.000Z",
    updated_at: "2026-12-06T09:00:00.000Z",
    author_id: DEMO_PROFILES[0].id,
    category_id: 1,
    author: DEMO_PROFILES[0],
    category: DEMO_CATEGORIES[0],
    commentCount: 2,
    likeCount: 12,
    viewerHasLiked: false,
  },
  {
    id: "demo-post-2",
    title: "Supabase Auth 注册后如何自动创建用户资料（Trigger 实战）",
    content:
      "在 Supabase 中，登录凭据保存在系统表 auth.users 中。为了避免直接暴露内部用户表，最佳实践是新建一张 public.profiles 表，并用 PostgreSQL 触发器 on_auth_user_created 监听新用户注册。\n\n你可以在本项目的 supabase/migrations/0001_initial_schema.sql 中查看 handle_new_user() 的完整实现，包括自动清洗用户名和冲突防重逻辑。",
    is_pinned: false,
    created_at: "2026-12-06T12:30:00.000Z",
    updated_at: "2026-12-06T12:30:00.000Z",
    author_id: DEMO_PROFILES[1].id,
    category_id: 3,
    author: DEMO_PROFILES[1],
    category: DEMO_CATEGORIES[2],
    commentCount: 1,
    likeCount: 8,
    viewerHasLiked: false,
  },
  {
    id: "demo-post-3",
    title: "Next.js 16 + Vercel 部署注意事项：proxy.ts 与异步 cookies()",
    content:
      "本项目基于最新的 Next.js 16 App Router：\n- 会话刷新采用 src/proxy.ts（取代旧版 middleware.ts）\n- 读取 Cookie 使用 await cookies()\n- 开启了 cacheComponents (PPR)，因此需要动态读取会话与数据库的区域使用 <Suspense> 包裹，静态导航壳可以秒开。\n\n完整架构说明与迭代路线图已经整理在根目录的 AGENT.md 中。",
    is_pinned: false,
    created_at: "2026-12-07T02:15:00.000Z",
    updated_at: "2026-12-07T02:15:00.000Z",
    author_id: DEMO_PROFILES[0].id,
    category_id: 2,
    author: DEMO_PROFILES[0],
    category: DEMO_CATEGORIES[1],
    commentCount: 0,
    likeCount: 6,
    viewerHasLiked: false,
  },
];

export const DEMO_COMMENTS: Record<string, PostComment[]> = {
  "demo-post-1": [
    {
      id: "demo-comment-1",
      post_id: "demo-post-1",
      author_id: DEMO_PROFILES[1].id,
      content: "这套流程很清晰！先在本地跑通 Supabase 注册和发帖，再推到 GitHub 接 Vercel。",
      created_at: "2026-12-06T10:15:00.000Z",
      updated_at: "2026-12-06T10:15:00.000Z",
      author: DEMO_PROFILES[1],
    },
    {
      id: "demo-comment-2",
      post_id: "demo-post-1",
      author_id: DEMO_PROFILES[0].id,
      content: "推荐阅读 docs/LEARNING_GUIDE.md，里面按请求链路拆解了 Cookie、Trigger 和 RLS。",
      created_at: "2026-12-06T11:00:00.000Z",
      updated_at: "2026-12-06T11:00:00.000Z",
      author: DEMO_PROFILES[0],
    },
  ],
  "demo-post-2": [
    {
      id: "demo-comment-3",
      post_id: "demo-post-2",
      author_id: DEMO_PROFILES[0].id,
      content: "补充一个小技巧：在 Supabase Dashboard 的 Table Editor 里可以直接观察注册后 profiles 表的实时写入。",
      created_at: "2026-12-06T13:10:00.000Z",
      updated_at: "2026-12-06T13:10:00.000Z",
      author: DEMO_PROFILES[0],
    },
  ],
};

export const DEMO_STATS: CommunityStats = {
  postCount: DEMO_POSTS.length,
  commentCount: 3,
  memberCount: DEMO_PROFILES.length,
};
