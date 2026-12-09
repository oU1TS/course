-- oU1TS Centralized Database - UITS Course Mastery ('course') Child Tables
-- Run this in the shared oU1TS Central Supabase SQL Editor after user_profile_schema.sql

-- 1. Student Progress, Playback Tracking & Bookmarks Table for Course Mastery
CREATE TABLE IF NOT EXISTS public.course_progress (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('lecture', 'discussion', 'resource', 'watch_party')),
  item_id TEXT NOT NULL,
  item_title TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  is_bookmarked BOOLEAN NOT NULL DEFAULT false,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, item_type, item_id)
);

-- Safe column upgrade if course_progress already existed
ALTER TABLE public.course_progress
  ADD COLUMN IF NOT EXISTS watched_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.course_progress
  ADD COLUMN IF NOT EXISTS duration_seconds INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_course_progress_user
  ON public.course_progress (user_id);

-- 2. Enable Row Level Security (RLS) on course_progress
ALTER TABLE public.course_progress ENABLE ROW LEVEL SECURITY;

-- 3. Strict User-Scoped RLS Policies for course_progress
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'course_progress' AND policyname = 'Users can view own course progress') THEN
    CREATE POLICY "Users can view own course progress" ON public.course_progress
      FOR SELECT USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'course_progress' AND policyname = 'Users can insert own course progress') THEN
    CREATE POLICY "Users can insert own course progress" ON public.course_progress
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'course_progress' AND policyname = 'Users can update own course progress') THEN
    CREATE POLICY "Users can update own course progress" ON public.course_progress
      FOR UPDATE USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'course_progress' AND policyname = 'Users can delete own course progress') THEN
    CREATE POLICY "Users can delete own course progress" ON public.course_progress
      FOR DELETE USING (auth.uid() = user_id);
  END IF;
END $$;

-- 4. Watch Party Rooms Table (host shares what they are watching; viewers watch at their own pace)
CREATE TABLE IF NOT EXISTS public.watch_party_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  room_name TEXT NOT NULL,
  host_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  host_name TEXT,
  video_url TEXT,
  video_title TEXT,
  video_desc TEXT,
  video_tag TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_watch_party_rooms_active
  ON public.watch_party_rooms (is_active, updated_at DESC);

ALTER TABLE public.watch_party_rooms ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'watch_party_rooms' AND policyname = 'Anyone can view watch party rooms') THEN
    CREATE POLICY "Anyone can view watch party rooms" ON public.watch_party_rooms
      FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'watch_party_rooms' AND policyname = 'Authenticated users can create rooms') THEN
    CREATE POLICY "Authenticated users can create rooms" ON public.watch_party_rooms
      FOR INSERT WITH CHECK (auth.uid() = host_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'watch_party_rooms' AND policyname = 'Hosts can update own rooms') THEN
    CREATE POLICY "Hosts can update own rooms" ON public.watch_party_rooms
      FOR UPDATE USING (auth.uid() = host_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'watch_party_rooms' AND policyname = 'Hosts can delete own rooms') THEN
    CREATE POLICY "Hosts can delete own rooms" ON public.watch_party_rooms
      FOR DELETE USING (auth.uid() = host_id);
  END IF;
END $$;

-- Enable Supabase Realtime broadcasts on watch_party_rooms (safe if already added)
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.watch_party_rooms;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
