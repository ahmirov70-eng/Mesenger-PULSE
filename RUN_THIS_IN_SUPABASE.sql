-- РЎРљРћРџРР РЈР™РўР• Р Р—РђРџРЈРЎРўРРўР• Р­РўРћРў РљРћР” Р’ SUPABASE SQL EDITOR
-- Р­РўРћ РќР•РћР‘РҐРћР”РРњРћ Р”Р›РЇ Р РђР‘РћРўР« РЎРўРђРўРЈРЎРћР’ (UPDATES)

CREATE TABLE IF NOT EXISTS public.stories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  media_url text NOT NULL,
  media_type text DEFAULT 'image',
  caption text,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + interval '24 hours')
);

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view stories" ON public.stories;
CREATE POLICY "Everyone can view stories" ON public.stories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage their own stories" ON public.stories;
CREATE POLICY "Users can manage their own stories" ON public.stories
  FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Р’РєР»СЋС‡Р°РµРј Realtime РґР»СЏ РІСЃРµС… С‚Р°Р±Р»РёС†
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime for table public.conversations, public.messages, public.stories;
commit;

-- Р’РђР–РќРћ: Р”Р»СЏ РјРіРЅРѕРІРµРЅРЅРѕРіРѕ РѕР±РЅРѕРІР»РµРЅРёСЏ СЃС‚Р°С‚СѓСЃР° "РџСЂРѕС‡РёС‚Р°РЅРѕ" (РґРІРµ РіР°Р»РѕС‡РєРё)
alter table public.conversations replica identity full;
alter table public.messages replica identity full;
alter table public.stories replica identity full;

-- РЈР±РµРґРёРјСЃСЏ, С‡С‚Рѕ РєРѕР»РѕРЅРєР° is_read СЃСѓС‰РµСЃС‚РІСѓРµС‚ РІ С‚Р°Р±Р»РёС†Рµ messages
-- ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS is_read boolean DEFAULT false;

-- РџРѕР»РёС‚РёРєР° РґР»СЏ РѕР±РЅРѕРІР»РµРЅРёСЏ СЃС‚Р°С‚СѓСЃР° РїСЂРѕС‡С‚РµРЅРёСЏ
-- DROP POLICY IF EXISTS "Users can update is_read for messages received" ON public.messages;
-- CREATE POLICY "Users can update is_read for messages received" ON public.messages
--  FOR UPDATE USING (
--    EXISTS (
--      SELECT 1 FROM public.conversations 
--      WHERE id = messages.conversation_id 
--      AND (user1_id = auth.uid() OR user2_id = auth.uid())
--    )
--  )
--  WITH CHECK (sender_id != auth.uid());


-- 25. ПРИНУДИТЕЛЬНОЕ ВКЛЮЧЕНИЕ REALTIME ДЛЯ ТАБЛИЦЫ СООБЩЕНИЙ
-- Бывает, что публикация FOR ALL TABLES не срабатывает для конкретных команд.
-- Мы пересоздаем ее максимально жестко.
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE public.messages, public.conversations, public.profiles;

-- Включаем INSERT/UPDATE/DELETE для публикации (явно)
ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;

-- Проверяем REPLICA IDENTITY (чтобы летели все данные)
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- ГЛОБАЛЬНЫЕ ПРАВА (если RLS мешает анонимным тестам)
-- Рассматриваем ситуацию, когда пользователь залогинен не в Supabase Auth, а просто локально.
-- Мы разрешаем чтение сообщений любому анониму для теста (ЕСЛИ ПОМОЖЕТ, ПОТОМ ЗАКРОЕМ).
DROP POLICY IF EXISTS " Allow any select for stories\ ON public.stories;
CREATE POLICY \Allow any select for stories\ ON public.stories FOR SELECT USING (true);

DROP POLICY IF EXISTS \Allow any select for messages\ ON public.messages;
CREATE POLICY \Allow any select for messages\ ON public.messages FOR SELECT USING (true);

DROP POLICY IF EXISTS \Allow any update for messages\ ON public.messages;
CREATE POLICY \Allow any update for messages\ ON public.messages FOR UPDATE USING (true);

-- Запросы для фото (Выполни в SQL Editor)
insert into storage.buckets (id, name, public) values ('chat_images', 'chat_images', true) on conflict (id) do nothing;
drop policy if exists "Anyone can view chat_images" on storage.objects;
create policy "Anyone can view chat_images" on storage.objects for select using ( bucket_id = 'chat_images' );
drop policy if exists "Authenticated users can upload to chat_images" on storage.objects;
create policy "Authenticated users can upload to chat_images" on storage.objects for insert to authenticated with check ( bucket_id = 'chat_images' );
alter table public.messages add column if not exists image_url text;

