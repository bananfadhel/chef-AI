
-- Drop existing permissive policies
DROP POLICY IF EXISTS "Anyone can read profiles by user_id" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can read meal logs" ON public.meal_logs;
DROP POLICY IF EXISTS "Anyone can insert meal logs" ON public.meal_logs;
DROP POLICY IF EXISTS "Anyone can delete meal logs" ON public.meal_logs;

-- Clear any existing demo data tied to text user_ids
DELETE FROM public.meal_logs;
DELETE FROM public.profiles;

-- Convert user_id columns to UUID referencing auth.users
ALTER TABLE public.profiles
  ALTER COLUMN user_id TYPE uuid USING user_id::uuid;

ALTER TABLE public.meal_logs
  ALTER COLUMN user_id TYPE uuid USING user_id::uuid;

-- Make user_id unique on profiles (one profile per user)
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_user_id_unique UNIQUE (user_id);

-- Add username column (unique, case-insensitive via citext-like lower index)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username text;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (lower(username));

-- Make profile fields nullable so a stub profile can be created at signup
ALTER TABLE public.profiles ALTER COLUMN name DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN age DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN weight DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN height DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN goal DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN activity_level DROP NOT NULL;
ALTER TABLE public.profiles ALTER COLUMN daily_calories DROP NOT NULL;

-- New strict RLS policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own meal logs"
  ON public.meal_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own meal logs"
  ON public.meal_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own meal logs"
  ON public.meal_logs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own meal logs"
  ON public.meal_logs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Auto-create a stub profile with username when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
