# ⚡ Supabase Setup Guide for InsightSphere AI

This application features complete **Supabase Authentication** (Email/Password, Registration, Password Resets) & State Persistence.

---

## 🛠️ Step 1: Connect your Supabase Project

You can connect Supabase in two ways:

### Option A: Via Environment Variables (Recommended for Development)
Create or edit `.env.local` in your root folder:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-actual-supabase-anon-key
```

### Option B: Directly from the Application UI
1. Launch the app in your browser (`npm run dev`).
2. On the **Login Page** or in the **Header Bar**, click **"Supabase Keys"**.
3. Paste your **Supabase URL** and **Anon Key**.
4. Click **Save Credentials**. The app will immediately connect to your Supabase backend!

---

## 🔐 Step 2: Configure Supabase Auth Settings

In your [Supabase Dashboard](https://supabase.com/dashboard):
1. Go to **Authentication** > **Providers** > **Email**.
2. Enable **Email Provider**.
3. (Optional) Disable "Confirm Email" if you want instant login without clicking email links during testing.

---

## 🗄️ Step 3: (Optional) User Profiles SQL Schema

Run this SQL snippet in your Supabase **SQL Editor** to create a custom user profiles table with automatic trigger on new user signup:

```sql
-- 1. Create Profiles Table
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT DEFAULT 'admin',
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile." ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- 3. Automatic Profile Creation Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role, avatar_url)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'role', 'admin'),
    'https://api.dicebear.com/7.x/avataaars/svg?seed=' || new.email
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## 🚀 Instant Demo Mode

If you haven't set up Supabase credentials yet, you can click **"Admin"**, **"Analyst"**, or **"Viewer"** under **Instant Demo Access** on the login page to immediately test the application dashboard!
