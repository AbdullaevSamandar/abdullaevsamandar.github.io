-- ============================================
-- 5-bosqich: izohlar va fayllar
-- Supabase -> SQL Editor -> New query -> to'liq nusxalab "Run"
-- ============================================


-- ========== 1. IZOHLAR ==========
create table if not exists public.comments (
  id          bigint generated always as identity primary key,
  post_id     bigint not null references public.posts (id) on delete cascade,
  parent_id   bigint references public.comments (id) on delete cascade,  -- javob bo'lsa: qaysi izohga
  user_id     uuid references public.profiles (id) on delete cascade default auth.uid(),
  author_name text,                     -- yozgan paytdagi username (trigger qo'yadi)
  is_author   boolean not null default false,  -- admin yozgan bo'lsa: "Muallif" belgisi
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);

alter table public.comments enable row level security;

-- Hamma e'lon qilingan postlardagi izohlarni o'qiydi
drop policy if exists "comments: hamma o'qiydi" on public.comments;
create policy "comments: hamma o'qiydi"
  on public.comments for select
  using (exists (select 1 from public.posts p where p.id = post_id and p.published));

-- Admin hamma izohni ko'radi
drop policy if exists "comments: admin ko'radi" on public.comments;
create policy "comments: admin ko'radi"
  on public.comments for select
  using (public.is_admin());

-- Kirgan foydalanuvchi faqat o'z nomidan yozadi.
-- Boshqa izohga javob (parent_id) faqat admin yoza oladi
drop policy if exists "comments: kirgan yozadi" on public.comments;
create policy "comments: kirgan yozadi"
  on public.comments for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and (parent_id is null or public.is_admin())
    and exists (select 1 from public.posts p where p.id = post_id and p.published)
  );

-- O'z izohini yoki admin istalgan izohni o'chiradi
drop policy if exists "comments: o'chirish" on public.comments;
create policy "comments: o'chirish"
  on public.comments for delete
  using (user_id = auth.uid() or public.is_admin());

-- Trigger: ism va "Muallif" belgisini foydalanuvchi o'zi soxtalashtira olmasin
create or replace function public.fill_comment_author()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  new.author_name := coalesce(
    (select username from public.profiles where id = auth.uid()),
    'foydalanuvchi'
  );
  new.is_author := public.is_admin();
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists before_comment_insert on public.comments;
create trigger before_comment_insert
  before insert on public.comments
  for each row execute function public.fill_comment_author();


-- ========== 2. FAYLLAR ==========
-- Fayllar haqida ma'lumot (nomi, tavsifi). Faylning o'zi Storage'da turadi
create table if not exists public.files (
  id           bigint generated always as identity primary key,
  title        text not null check (char_length(title) between 1 and 200),
  description  text,
  path         text not null unique,     -- Storage ichidagi joyi
  size_bytes   bigint,
  created_at   timestamptz not null default now()
);

alter table public.files enable row level security;

-- Faqat kirgan foydalanuvchilar fayllar ro'yxatini ko'radi
drop policy if exists "files: kirganlar ko'radi" on public.files;
create policy "files: kirganlar ko'radi"
  on public.files for select
  to authenticated
  using (true);

-- Faqat admin qo'shadi va o'chiradi
drop policy if exists "files: admin qo'shadi" on public.files;
create policy "files: admin qo'shadi"
  on public.files for insert
  with check (public.is_admin());

drop policy if exists "files: admin o'chiradi" on public.files;
create policy "files: admin o'chiradi"
  on public.files for delete
  using (public.is_admin());

-- Storage "savati" (bucket). public = false: havolani bilgan har kim ham ocha olmaydi
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do nothing;

-- Kirgan foydalanuvchilar yuklab oladi
drop policy if exists "storage files: kirganlar yuklab oladi" on storage.objects;
create policy "storage files: kirganlar yuklab oladi"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'files');

-- Faqat admin fayl yuklaydi va o'chiradi
drop policy if exists "storage files: admin yuklaydi" on storage.objects;
create policy "storage files: admin yuklaydi"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'files' and public.is_admin());

drop policy if exists "storage files: admin o'chiradi" on storage.objects;
create policy "storage files: admin o'chiradi"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'files' and public.is_admin());


-- ========== 3. KONTAKT XABARLARI ==========
create table if not exists public.messages (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 100),
  email       text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  body        text not null check (char_length(body) between 1 and 3000),
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table public.messages enable row level security;

-- Har kim (kirmagan ham) xabar yubora oladi, lekin o'qiy olmaydi
drop policy if exists "messages: hamma yuboradi" on public.messages;
create policy "messages: hamma yuboradi"
  on public.messages for insert
  to anon, authenticated
  with check (is_read = false);

-- Faqat admin o'qiydi, "o'qildi" qiladi va o'chiradi
drop policy if exists "messages: admin o'qiydi" on public.messages;
create policy "messages: admin o'qiydi"
  on public.messages for select
  using (public.is_admin());

drop policy if exists "messages: admin o'zgartiradi" on public.messages;
create policy "messages: admin o'zgartiradi"
  on public.messages for update
  using (public.is_admin());

drop policy if exists "messages: admin o'chiradi" on public.messages;
create policy "messages: admin o'chiradi"
  on public.messages for delete
  using (public.is_admin());


-- ========== 4. XAVFSIZLIK: FAYL HAJMI CHEKLOVI ==========
-- Bitta fayl 50 MB dan katta bo'lmasin (bepul tarifda joy cheklangan)
update storage.buckets set file_size_limit = 52428800 where id = 'files';
