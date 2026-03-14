-- Выполни этот SQL-код в Supabase SQL Editor, чтобы добавить поддержку фото!

-- 1. Создаем бакет для хранения картинок из чата
insert into storage.buckets (id, name, public)
values ('chat_images', 'chat_images', true)
on conflict (id) do nothing;

-- 2. Разрешаем чтение всем
drop policy if exists "Anyone can view chat_images" on storage.objects;
create policy "Anyone can view chat_images"
  on storage.objects for select
  using ( bucket_id = 'chat_images' );

-- 3. Разрешаем загрузку авторизованным пользователям
drop policy if exists "Authenticated users can upload to chat_images" on storage.objects;
create policy "Authenticated users can upload to chat_images"
  on storage.objects for insert
  to authenticated
  with check ( bucket_id = 'chat_images' );

-- 4. Добавляем колонку image_url в таблицу messages
alter table public.messages add column if not exists image_url text;
