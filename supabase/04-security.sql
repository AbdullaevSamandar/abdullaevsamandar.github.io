-- =====================================================
-- 04-security.sql: qo'shimcha himoya
-- Bu faylni necha marta ishga tushirsangiz ham xato bermaydi.
--
-- 1) Matn uzunligiga chegaralar (brauzerdagi tekshiruvni chetlab
--    o'tgan xaker ham juda uzun matn yubora olmaydi)
-- 2) Fayl turlari "oq ro'yxati" (faqat ruxsat berilgan turlar)
-- 3) Spamga qarshi: kontakt formasi va izohlarga tezlik chegarasi
-- =====================================================


-- ========== 1. UZUNLIK CHEGARALARI ==========
-- Post matni: ko'pi bilan 20 000 belgi
alter table public.posts drop constraint if exists posts_body_length;
alter table public.posts add constraint posts_body_length
  check (char_length(body) between 1 and 20000);

-- Fayl tavsifi: ko'pi bilan 300 belgi
alter table public.files drop constraint if exists files_description_length;
alter table public.files add constraint files_description_length
  check (description is null or char_length(description) <= 300);

-- Kontakt xabaridagi email haqiqiy emailga o'xshasin (misol: ism@sayt.uz)
alter table public.messages drop constraint if exists messages_email_format;
alter table public.messages add constraint messages_email_format
  check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');


-- ========== 2. FAYL TURLARI ==========
-- Savatga faqat shu turdagi fayllar tushadi. HTML, SVG, JS kabi
-- ichida kod bo'lishi mumkin bo'lgan fayllar rad etiladi.
update storage.buckets
set allowed_mime_types = array[
      'application/pdf', 'application/zip', 'application/x-zip-compressed', 'text/plain',
      'image/png', 'image/jpeg', 'image/webp',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'audio/mpeg', 'video/mp4'
    ],
    file_size_limit = 52428800          -- 50 MB
where id = 'files';


-- ========== 3. SPAMGA QARSHI TEZLIK CHEGARASI ==========
-- Kontakt formasi: bitta emaildan 10 daqiqada ko'pi bilan 3 ta xabar,
-- hammadan birga soatiga ko'pi bilan 30 ta xabar.
-- security definer: hisoblash uchun hamma xabarlarni ko'ra oladi
-- (oddiy foydalanuvchi esa baribir ularni o'qiy olmaydi)
create or replace function public.limit_messages()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.messages
      where lower(email) = lower(new.email)
        and created_at > now() - interval '10 minutes') >= 3
  or (select count(*) from public.messages
      where created_at > now() - interval '1 hour') >= 30
  then
    raise exception 'too many messages' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists before_message_insert on public.messages;
create trigger before_message_insert
  before insert on public.messages
  for each row execute function public.limit_messages();


-- Izohlar: bitta foydalanuvchi 1 daqiqada ko'pi bilan 5 ta,
-- bir kunda ko'pi bilan 100 ta izoh yoza oladi
create or replace function public.limit_comments()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.comments
      where user_id = auth.uid()
        and created_at > now() - interval '1 minute') >= 5
  or (select count(*) from public.comments
      where user_id = auth.uid()
        and created_at > now() - interval '1 day') >= 100
  then
    raise exception 'too many comments' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists before_comment_limit on public.comments;
create trigger before_comment_limit
  before insert on public.comments
  for each row execute function public.limit_comments();

-- Bu funksiyalarni tashqaridan to'g'ridan-to'g'ri chaqirib bo'lmasin
revoke execute on function public.limit_messages() from public, anon, authenticated;
revoke execute on function public.limit_comments() from public, anon, authenticated;
