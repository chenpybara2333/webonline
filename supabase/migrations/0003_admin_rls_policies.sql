-- =============================================================================
-- WebOnline 社区论坛原型 - Phase 3 管理后台 RLS 与防越权迁移脚本
-- 文件：supabase/migrations/0003_admin_rls_policies.sql
-- 说明：
--   1. 新增 public.is_admin() 辅助函数，判断当前 Supabase 登录用户是否为 admin 角色
--   2. 防止普通用户通过客户端直接 UPDATE profiles.role 提权为管理员
--   3. 为 admin 角色开放 posts / comments / categories / profiles 管理 RLS 策略
-- 提示：若在服务端配置了 SUPABASE_SERVICE_ROLE_KEY（Secret Key），/admin 后台会自动
--       走服务端管理客户端；本脚本同时完善了数据库层的角色安全防线，建议一并执行！
-- =============================================================================

-- 1. 管理员角色判定函数（security definer 避免策略内部递归查询 profiles）
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- 2. 防止普通登录用户通过客户端自改 role 提权（service_role / postgres 与现有 admin 放行）
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only administrators can change user roles';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- 3. 管理员对 posts 的置顶/编辑/删除权限
drop policy if exists "Admins can update any post" on public.posts;
create policy "Admins can update any post"
  on public.posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete any post" on public.posts;
create policy "Admins can delete any post"
  on public.posts for delete
  to authenticated
  using (public.is_admin());

-- 4. 管理员对 comments 的删除权限
drop policy if exists "Admins can delete any comment" on public.comments;
create policy "Admins can delete any comment"
  on public.comments for delete
  to authenticated
  using (public.is_admin());

-- 5. 管理员对 categories 的增删改权限
drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using (public.is_admin());

-- 6. 管理员更新成员角色权限
drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
