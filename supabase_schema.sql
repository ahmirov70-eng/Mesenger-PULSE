-- 1. РЈРґР°Р»СЏРµРј Рё СЃРѕР·РґР°РµРј Р·Р°РЅРѕРІРѕ СЃ РџР РђР’РР›Р¬РќР«РњР РєРѕР»РѕРЅРєР°РјРё (РЅСѓР¶РЅС‹ РґР»СЏ РїРѕРёСЃРєР° Рё Р±РёРѕ)
DROP TABLE IF EXISTS public.profiles CASCADE;

CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  email text UNIQUE NOT NULL,
  username text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  bio text,
  updated_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  last_seen timestamp with time zone DEFAULT now(),
  
  -- РњРёРЅРёРјР°Р»СЊРЅР°СЏ РґР»РёРЅР° РЅРёРєРЅРµР№РјР° 3 СЃРёРјРІРѕР»Р° РґР»СЏ РЅР°РґРµР¶РЅРѕСЃС‚Рё
  CONSTRAINT username_length CHECK (char_length(username) >= 3)
);

-- 2. Р¤СѓРЅРєС†РёСЏ Р°РІС‚РѕРјР°С‚РёС‡РµСЃРєРѕРіРѕ РїСЂРѕС„РёР»СЏ (Р’СЃРµ РёСЃРїСЂР°РІР»РµРЅРѕ)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, username, full_name, avatar_url)
  VALUES (
    new.id, 
    new.email, 
    -- РЎРѕР·РґР°РµРј РЅРёРєРЅРµР№Рј РёР· РїРѕС‡С‚С‹, РµСЃР»Рё РµРіРѕ РЅРµС‚
    COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 
    -- РСЃРїСЂР°РІР»РµРЅРѕ: РґРѕР±Р°РІР»РµРЅ РѕРїРµСЂР°С‚РѕСЂ ||
    COALESCE(new.raw_user_meta_data->>'avatar_url', 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || new.id)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. РЈСЃС‚Р°РЅРѕРІРєР° С‚СЂРёРіРіРµСЂР°
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. РџРµСЂРµРЅРѕСЃ СЃСѓС‰РµСЃС‚РІСѓСЋС‰РёС… СЋР·РµСЂРѕРІ (Р’СЃРµ РёСЃРїСЂР°РІР»РµРЅРѕ)
INSERT INTO public.profiles (id, email, username, full_name, avatar_url)
SELECT 
  id, 
  email, 
  COALESCE(raw_user_meta_data->>'username', split_part(email, '@', 1)),
  COALESCE(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), 
  -- РСЃРїСЂР°РІР»РµРЅРѕ: РґРѕР±Р°РІР»РµРЅ РѕРїРµСЂР°С‚РѕСЂ ||
  'https://api.dicebear.com/7.x/avataaars/svg?seed=' || id
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 5. Р‘РµР·РѕРїР°СЃРЅРѕСЃС‚СЊ (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage their own profile" ON public.profiles;
CREATE POLICY "Users can manage their own profile" ON public.profiles
  FOR ALL TO authenticated USING (auth.uid() = id);

-- 6. РўР°Р±Р»РёС†Р° РґРёР°Р»РѕРіРѕРІ (С‡Р°С‚РѕРІ)
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  user2_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_message text,
  last_message_time timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(user1_id, user2_id)
);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

-- РљР°Р¶РґС‹Р№ РїРѕР»СЊР·РѕРІР°С‚РµР»СЊ РІРёРґРёС‚ С‚РѕР»СЊРєРѕ СЃРІРѕРё РґРёР°Р»РѕРіРё
CREATE POLICY "Users can view their own conversations" ON public.conversations
  FOR SELECT USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create conversations" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

-- 7. РўР°Р±Р»РёС†Р° СЃРѕРѕР±С‰РµРЅРёР№
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  text text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- РџРѕР»СЊР·РѕРІР°С‚РµР»СЊ РІРёРґРёС‚ СЃРѕРѕР±С‰РµРЅРёСЏ С‚РѕР»СЊРєРѕ РІ СЃРІРѕРёС… РґРёР°Р»РѕРіР°С…
CREATE POLICY "Users can view messages in their conversations" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations 
      WHERE id = messages.conversation_id 
      AND (user1_id = auth.uid() OR user2_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages" ON public.messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- 8. Р’РљР›Р®Р§РђР•Рњ РњР“РќРћР’Р•РќРќРЈР® Р”РћРЎРўРђР’РљРЈ (REALTIME)
-- Р­С‚Рѕ РєСЂРёС‚РёС‡РµСЃРєРё РІР°Р¶РЅРѕ, С‡С‚РѕР±С‹ СЃРѕРѕР±С‰РµРЅРёСЏ РїРѕСЏРІР»СЏР»РёСЃСЊ СЃСЂР°Р·Сѓ Р±РµР· РїРµСЂРµР·Р°РіСЂСѓР·РєРё
begin;
  -- РЈРґР°Р»СЏРµРј СЃС‚Р°СЂСѓСЋ РїСѓР±Р»РёРєР°С†РёСЋ, РµСЃР»Рё РѕРЅР° Р±С‹Р»Р°
  drop publication if exists supabase_realtime;
  -- РЎРѕР·РґР°РµРј РЅРѕРІСѓСЋ РґР»СЏ РЅСѓР¶РЅС‹С… РЅР°Рј С‚Р°Р±Р»РёС†
  create publication supabase_realtime for table public.conversations, public.messages;
commit;

-- Р Р°Р·СЂРµС€Р°РµРј С‚Р°Р±Р»РёС†Р°Рј РѕС‚РїСЂР°РІР»СЏС‚СЊ РґР°РЅРЅС‹Рµ РІ СЂРµР°Р»СЊРЅРѕРј РІСЂРµРјРµРЅРё
alter table public.conversations replica identity full;
alter table public.messages replica identity full;
alter table public.messages replica identity full;


-- 9. Таблица историй (статусов)
CREATE TABLE IF NOT EXISTS public.stories (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  media_url text NOT NULL,
  media_type text DEFAULT 'image', -- 'image' или 'video'
  caption text,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + interval '24 hours')
);

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

CREATE POLICY Everyone can view stories ON public.stories
  FOR SELECT USING (true);

CREATE POLICY Users can manage their own stories ON public.stories
  FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Добавляем в Realtime
begin;
  drop publication if exists supabase_realtime;
  create publication supabase_realtime for table public.conversations, public.messages, public.stories;
commit;

alter table public.stories replica identity full;



-- 10. Политика обновления для сообщений (для статуса " прочитано\)
CREATE POLICY \Users can update is_read for messages received\ ON public.messages
 FOR UPDATE USING (
 EXISTS (
 SELECT 1 FROM public.conversations 
 WHERE id = messages.conversation_id 
 AND (user1_id = auth.uid() OR user2_id = auth.uid())
 )
 )
 WITH CHECK (
 -- Пользователь может менять только поле is_read и только для сообщений, где он НЕ отправитель
 sender_id != auth.uid()
 );

-- Инструкция по обновлению:
-- Пожалуйста, примените этот SQL в панели Supabase SQL Editor.



-- 11. ФИКС РЕАЛТАЙМА И ПОЛИТИК (Для работы без F5)

-- Разрешаем обновление последнего сообщения в диалоге
DROP POLICY IF EXISTS " Users can update their conversations\ ON public.conversations;
CREATE POLICY \Users can update their conversations\ ON public.conversations
 FOR UPDATE USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- Убеждаемся, что репликация включена на максимум для всех таблиц
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.stories REPLICA IDENTITY FULL;

-- Пересоздаем публикацию для надежности
BEGIN;
 DROP PUBLICATION IF EXISTS supabase_realtime;
 CREATE PUBLICATION supabase_realtime FOR TABLE 
 public.profiles, 
 public.conversations, 
 public.messages, 
 public.stories;
COMMIT;

-- Инструкция: обязательно выполните этот SQL в Supabase -> SQL Editor!



-- 12. ГЛОБАЛЬНЫЙ ФИКС РЕАЛТАЙМА И ПУБЛИКАЦИЙ
-- (Версия для полной синхронизации всех таблиц)

-- 1. Сбрасываем старую публикацию полностью
DROP PUBLICATION IF EXISTS supabase_realtime;

-- 2. Включаем Realtime для конкретных таблиц в базе
-- Это делается через системную таблицу Supabase
-- Для каждой таблицы нужно убедиться, что она в списке реалтайма в дашборде.
-- Но этот SQL скрипт добавляет их в публикацию.

CREATE PUBLICATION supabase_realtime FOR TABLE 
  public.profiles, 
  public.conversations, 
  public.messages, 
  public.stories;

-- 3. Убеждаемся, что Replica Identity FULL включено
-- Без этого UPDATE и DELETE не передают полные данные в реалтайм
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.stories REPLICA IDENTITY FULL;

-- 4. Проверка политик сообщений (Select должен быть доступен обоим участникам)
DROP POLICY IF EXISTS " Users can view messages in their conversations\ ON public.messages;
CREATE POLICY \Users can view messages in their conversations\ ON public.messages
 FOR SELECT USING (
 EXISTS (
 SELECT 1 FROM public.conversations 
 WHERE id = messages.conversation_id 
 AND (user1_id = auth.uid() OR user2_id = auth.uid())
 )
 );

-- Инструкция: Примените этот скрипт в SQL Editor и ОБНОВИТЕ СТРАНИЦУ приложения.



-- 13. ПРЯМАЯ ПРОВЕРКА REALTIME (ГЛОБАЛЬНО)
-- Удаляем все старые публикации и создаем одну мощную
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR ALL TABLES;

-- Включаем FULL REPLICA IDENTITY (чтобы реалтайм видел всё!)
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.conversations REPLICA IDENTITY FULL;
ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER TABLE public.stories REPLICA IDENTITY FULL;

-- Проверяем права на чтение (чтобы micrasoft видел сообщения от avast)
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;



-- 20. ФИНАЛЬНЫЙ ФИКС СИММЕТРИИ
-- Гарантируем, что на одну пару пользователей только ОДИН чат в БД
DELETE FROM public.conversations a USING public.conversations b
WHERE a.id > b.id 
  AND ((a.user1_id = b.user1_id AND a.user2_id = b.user2_id) 
       OR (a.user1_id = b.user2_id AND a.user2_id = b.user1_id));

-- Включаем Realtime на 100% для сообщений
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR ALL TABLES;
ALTER TABLE public.messages REPLICA IDENTITY FULL;

