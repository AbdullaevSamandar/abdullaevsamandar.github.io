-- ============================================
-- 2-bosqich: foydalanuvchi profillari va admin roli
-- Supabase -> SQL Editor -> "New query" ga to'liq nusxalab, "Run" bosing
-- ============================================

-- 1. PROFILES jadvali: har bir foydalanuvchi uchun bitta qator
--    (parol bu yerda saqlanmaydi: parollarni Supabase o'zi shifrlab saqlaydi)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text unique check (username ~ '^[a-zA-Z0-9_]{3,20}$'),
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

-- 2. RLS (Row Level Security): "har bir xonaga qulf". Yoqilmasa, hamma hammani ko'radi
alter table public.profiles enable row level security;

-- 3. Yordamchi funksiya: hozir kirgan odam admin'mi?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 4. Qoidalar (policy)
-- Har kim faqat o'z profilini ko'radi
create policy "profiles: o'zini ko'radi"
  on public.profiles for select
  using (auth.uid() = id);

-- Admin hamma profillarni ko'radi
create policy "profiles: admin hammani ko'radi"
  on public.profiles for select
  using (public.is_admin());

-- Har kim faqat o'z profilini o'zgartira oladi
create policy "profiles: o'zini o'zgartiradi"
  on public.profiles for update
  using (auth.uid() = id);

-- (Admin rollarni o'zgartirishi uchun keyingi bosqichda alohida xavfsiz funksiya yozamiz)

-- Oddiy foydalanuvchi faqat "username" ustunini o'zgartira oladi, "role" ni emas.
-- Aks holda har kim o'zini admin qilib qo'yardi!
revoke update on public.profiles from authenticated;
grant update (username) on public.profiles to authenticated;

-- 5. Avtomatik profil: kimdir ro'yxatdan o'tishi bilan profiles'ga qator qo'shiladi
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', new.raw_user_meta_data ->> 'user_name')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
