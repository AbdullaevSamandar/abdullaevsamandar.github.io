-- ============================================
-- 4-bosqich: blog postlari va admin funksiyalari
-- Supabase -> SQL Editor -> New query -> to'liq nusxalab "Run"
-- ============================================

-- 1. POSTS jadvali: blog maqolalari
create table if not exists public.posts (
  id          bigint generated always as identity primary key,
  title       text not null check (char_length(title) between 1 and 200),
  body        text not null,
  published   boolean not null default false,   -- false: qoralama, faqat admin ko'radi
  author_id   uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.posts enable row level security;

-- Hamma (kirmaganlar ham) faqat e'lon qilingan postlarni o'qiydi
create policy "posts: hamma e'lon qilinganni o'qiydi"
  on public.posts for select
  using (published = true);

-- Admin hammasini (qoralamalarni ham) ko'radi
create policy "posts: admin hammasini ko'radi"
  on public.posts for select
  using (public.is_admin());

-- Faqat admin yozadi, o'zgartiradi, o'chiradi
create policy "posts: admin qo'shadi"
  on public.posts for insert
  with check (public.is_admin());

create policy "posts: admin o'zgartiradi"
  on public.posts for update
  using (public.is_admin());

create policy "posts: admin o'chiradi"
  on public.posts for delete
  using (public.is_admin());


-- 2. Admin uchun foydalanuvchilar ro'yxati (email bilan).
--    Email auth.users jadvalida turadi, oddiy foydalanuvchi uni ko'ra olmaydi.
create or replace function public.admin_list_users()
returns table (id uuid, username text, email text, role text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Ruxsat yo''q';
  end if;
  return query
    select p.id, p.username, u.email::text, p.role, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;


-- 3. Admin foydalanuvchi rolini o'zgartiradi (user <-> admin)
create or replace function public.set_user_role(target uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Ruxsat yo''q';
  end if;
  if target = auth.uid() then
    raise exception 'O''zingizning rolingizni o''zgartira olmaysiz';
  end if;
  if new_role not in ('user', 'admin') then
    raise exception 'Noto''g''ri rol';
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;


-- 4. Admin foydalanuvchini o'chiradi (akkaunti butunlay o'chadi)
create or replace function public.admin_delete_user(target uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Ruxsat yo''q';
  end if;
  if target = auth.uid() then
    raise exception 'O''zingizni o''chira olmaysiz';
  end if;
  delete from auth.users where id = target;   -- profiles ham avtomatik o'chadi (cascade)
end;
$$;

-- Bu funksiyalarni faqat kirgan foydalanuvchilar chaqira oladi (ichida admin tekshiruvi bor)
revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.set_user_role(uuid, text) from public, anon;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.set_user_role(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
