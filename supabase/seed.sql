-- =============================================================================
-- 可选脚本：在你通过页面注册第一个账号后，如果想快速灌入几篇测试帖子，
-- 可以在 Supabase Dashboard -> SQL Editor 中运行以下语句。
-- 它会自动取当前最新注册的 1 位用户作为作者，写入 2 篇欢迎帖。
-- =============================================================================

do $$
declare
  first_user_id uuid;
  cat_general bigint;
  cat_supabase bigint;
begin
  select id into first_user_id from public.profiles order by created_at asc limit 1;
  if first_user_id is null then
    raise notice '尚未检测到任何用户，请先在论坛 /register 页面注册一个账号后再执行 seed.sql';
    return;
  end if;

  select id into cat_general from public.categories where slug = 'general' limit 1;
  select id into cat_supabase from public.categories where slug = 'supabase' limit 1;

  insert into public.posts (author_id, category_id, title, content, is_pinned)
  values
    (
      first_user_id,
      cat_general,
      '欢迎来到 WebOnline 社区论坛！',
      E'这是连接 Supabase PostgreSQL 数据库后的第一篇置顶欢迎帖。\n\n你可以试着：\n1. 点击右上角「发新帖」创建一篇自己的讨论\n2. 给这篇帖子点赞或发表一条评论\n3. 注册第二个测试账号，亲自验证 Supabase RLS 如何保护别人的帖子不被他人删除！',
      true
    ),
    (
      first_user_id,
      cat_supabase,
      'Supabase Auth + RLS 权限设计笔记',
      E'在这个原型中，我们开启了所有业务表的 Row Level Security (RLS)：\n\n- profiles / categories / posts / comments / post_likes 默认对所有访客公开可读\n- 只有已登录用户（authenticated）且 auth.uid() 匹配作者字段时，才能写入或修改自己的数据\n- 用户注册时由 Postgres Trigger 自动同步创建 profiles 资料，无需前端额外插入。',
      false
    );
end;
$$;
