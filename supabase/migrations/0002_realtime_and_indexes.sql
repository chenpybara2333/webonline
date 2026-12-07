-- =============================================================================
-- WebOnline 社区论坛原型 - Phase 2 Realtime 推送与查询/搜索索引迁移脚本
-- 文件：supabase/migrations/0002_realtime_and_indexes.sql
-- 使用方式：在 Supabase Dashboard -> SQL Editor 中粘贴全部内容并点击 Run 执行
-- 特性：幂等设计（重复执行安全，不会报错或破坏已有数据）
-- =============================================================================

-- 1. 为 comments 表开启 FULL Replica Identity，确保 Realtime DELETE 事件也能携带 post_id 供频道过滤
alter table public.comments replica identity full;

-- 2. 安全地将 public.comments 加入 supabase_realtime Publication（支持 Postgres Changes 实时订阅）
do $$
begin
  if exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    alter publication supabase_realtime add table public.comments;
  end if;
exception
  when duplicate_object then
    null;
end $$;

-- 3. 评论与成员时间倒序索引（加速最新评论与活跃成员查询）
create index if not exists comments_created_at_idx
  on public.comments (created_at desc);

create index if not exists profiles_created_at_idx
  on public.profiles (created_at desc);

-- 4. 帖子版块分页复合索引（覆盖按版块筛选 + 置顶优先 + 时间倒序分页）
create index if not exists posts_category_pinned_created_idx
  on public.posts (category_id, is_pinned desc, created_at desc);

-- 5. 帖子标题小写索引与全文检索 GIN 索引（加速论坛关键词检索）
create index if not exists posts_title_lower_idx
  on public.posts (lower(title));

create index if not exists posts_search_tsv_idx
  on public.posts
  using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, '')));
