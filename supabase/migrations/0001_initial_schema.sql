-- =============================================================================
-- WebOnline 社区论坛原型 - 初始化数据库迁移脚本
-- 文件：supabase/migrations/0001_initial_schema.sql
-- 使用方式：在 Supabase Dashboard -> SQL Editor 中粘贴全部内容并点击 Run 执行
-- 特性：幂等设计（重复执行不会破坏已有数据），包含完整 RLS 行级安全策略
-- =============================================================================

-- 1. 通用触发器函数：自动更新 updated_at 时间戳
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- 2. 用户公开资料表 (public.profiles)
-- 与 Supabase Auth 内部表 auth.users 一对一关联，避免在业务查询中直接暴露 auth.users
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  bio text not null default '',
  avatar_color text not null default 'indigo',
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint username_length check (char_length(username) >= 2 and char_length(username) <= 32),
  constraint display_name_length check (char_length(display_name) >= 1 and char_length(display_name) <= 40),
  constraint bio_length check (char_length(bio) <= 240)
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 注册自动建档触发器：当 auth.users 插入新用户时，自动写入 public.profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  clean_username text;
  final_username text;
  final_display_name text;
  palette text[] := array['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'];
  picked_color text;
begin
  raw_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'user'), '@', 1)
  );

  -- 仅保留字母、数字、下划线和连字符，并转小写
  clean_username := lower(regexp_replace(raw_username, '[^a-zA-Z0-9_-]', '', 'g'));
  if char_length(clean_username) < 2 then
    clean_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  clean_username := left(clean_username, 24);

  -- 若用户名已存在，则自动追加 UUID 片段防冲突
  if exists (select 1 from public.profiles where username = clean_username) then
    final_username := left(clean_username, 18) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  else
    final_username := clean_username;
  end if;

  final_display_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
  if final_display_name is null then
    final_display_name := final_username;
  end if;
  final_display_name := left(final_display_name, 40);

  picked_color := palette[1 + (abs(hashtext(new.id::text)) % array_length(palette, 1))];

  insert into public.profiles (id, username, display_name, avatar_color)
  values (new.id, final_username, final_display_name, picked_color)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- 3. 论坛版块表 (public.categories)
-- =============================================================================
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  slug text unique not null,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- =============================================================================
-- 4. 帖子表 (public.posts)
-- =============================================================================
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category_id bigint not null references public.categories(id) on delete restrict,
  title text not null,
  content text not null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint post_title_length check (char_length(trim(title)) >= 3 and char_length(title) <= 120),
  constraint post_content_length check (char_length(trim(content)) >= 5 and char_length(content) <= 10000)
);

create index if not exists posts_created_at_idx on public.posts (is_pinned desc, created_at desc);
create index if not exists posts_category_idx on public.posts (category_id, created_at desc);
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 5. 评论表 (public.comments)
-- =============================================================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint comment_content_length check (char_length(trim(content)) >= 1 and char_length(content) <= 3000)
);

create index if not exists comments_post_idx on public.comments (post_id, created_at asc);
create index if not exists comments_author_idx on public.comments (author_id, created_at desc);

drop trigger if exists comments_set_updated_at on public.comments;
create trigger comments_set_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 6. 帖子点赞表 (public.post_likes)
-- 复合主键 (post_id, user_id) 天然防止同一用户重复点赞
-- =============================================================================
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (post_id, user_id)
);

create index if not exists post_likes_post_idx on public.post_likes (post_id);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

-- =============================================================================
-- 7. 开启 RLS（行级安全策略）并配置精确权限
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_likes enable row level security;

-- profiles 策略
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- categories 策略（公开只读）
drop policy if exists "Categories are viewable by everyone" on public.categories;
create policy "Categories are viewable by everyone"
  on public.categories for select
  using (true);

-- posts 策略
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select
  using (true);

drop policy if exists "Authenticated users can create posts" on public.posts;
create policy "Authenticated users can create posts"
  on public.posts for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Authors can update their own posts" on public.posts;
create policy "Authors can update their own posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors can delete their own posts" on public.posts;
create policy "Authors can delete their own posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = author_id);

-- comments 策略
drop policy if exists "Comments are viewable by everyone" on public.comments;
create policy "Comments are viewable by everyone"
  on public.comments for select
  using (true);

drop policy if exists "Authenticated users can create comments" on public.comments;
create policy "Authenticated users can create comments"
  on public.comments for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Authors can update their own comments" on public.comments;
create policy "Authors can update their own comments"
  on public.comments for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors can delete their own comments" on public.comments;
create policy "Authors can delete their own comments"
  on public.comments for delete
  to authenticated
  using (auth.uid() = author_id);

-- post_likes 策略
drop policy if exists "Likes are viewable by everyone" on public.post_likes;
create policy "Likes are viewable by everyone"
  on public.post_likes for select
  using (true);

drop policy if exists "Authenticated users can like posts" on public.post_likes;
create policy "Authenticated users can like posts"
  on public.post_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unlike their own likes" on public.post_likes;
create policy "Users can unlike their own likes"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- =============================================================================
-- 8. 预置初始版块数据
-- =============================================================================
insert into public.categories (slug, name, description, sort_order)
values
  ('general', '综合讨论', '自由交流开发心得、产品想法与社区日常', 1),
  ('vercel', 'Vercel 部署', 'Next.js、Serverless、Preview 部署与性能优化', 2),
  ('supabase', 'Supabase 实战', 'PostgreSQL、Auth 认证、RLS 权限策略与触发器', 3),
  ('showcase', '项目展示', '分享你的原型作品、Demo 链接与架构复盘', 4),
  ('qna', '问答求助', '遇到报错、设计困惑？发帖一起排坑', 5)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;
