-- Enable required extensions
create extension if not exists pgcrypto;

-- Profiles table mirrors auth.users and stores user metadata
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Categories belong to a user; name unique per user
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  unique(user_id, name)
);

alter table public.categories enable row level security;
create index if not exists categories_user_idx on public.categories(user_id);

-- Expenses belong to a user and optional category
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'INR',
  description text,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;
create index if not exists expenses_user_idx on public.expenses(user_id);
create index if not exists expenses_date_idx on public.expenses(occurred_on);
create index if not exists expenses_category_idx on public.expenses(category_id);

-- Incomes belong to a user (mirrors expenses without category)
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'INR',
  source text,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.incomes enable row level security;
create index if not exists incomes_user_idx on public.incomes(user_id);
create index if not exists incomes_date_idx on public.incomes(occurred_on);

-- RLS Policies (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_own'
  ) THEN
    CREATE POLICY "profiles_select_own"
      ON public.profiles FOR SELECT
      USING ((SELECT auth.uid()) = id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_insert_self'
  ) THEN
    CREATE POLICY "profiles_insert_self"
      ON public.profiles FOR INSERT
      WITH CHECK ((SELECT auth.uid()) = id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own'
  ) THEN
    CREATE POLICY "profiles_update_own"
      ON public.profiles FOR UPDATE
      USING ((SELECT auth.uid()) = id)
      WITH CHECK ((SELECT auth.uid()) = id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_delete_own'
  ) THEN
    CREATE POLICY "profiles_delete_own"
      ON public.profiles FOR DELETE
      USING ((SELECT auth.uid()) = id);
  END IF;
END
$$;

-- Categories policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'categories_select_own'
  ) THEN
    CREATE POLICY "categories_select_own"
      ON public.categories FOR SELECT
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'categories_insert_own'
  ) THEN
    CREATE POLICY "categories_insert_own"
      ON public.categories FOR INSERT
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'categories_update_own'
  ) THEN
    CREATE POLICY "categories_update_own"
      ON public.categories FOR UPDATE
      USING ((SELECT auth.uid()) = user_id)
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'categories' AND policyname = 'categories_delete_own'
  ) THEN
    CREATE POLICY "categories_delete_own"
      ON public.categories FOR DELETE
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

-- Expenses policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'expenses' AND policyname = 'expenses_select_own'
  ) THEN
    CREATE POLICY "expenses_select_own"
      ON public.expenses FOR SELECT
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'expenses' AND policyname = 'expenses_insert_own'
  ) THEN
    CREATE POLICY "expenses_insert_own"
      ON public.expenses FOR INSERT
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'expenses' AND policyname = 'expenses_update_own'
  ) THEN
    CREATE POLICY "expenses_update_own"
      ON public.expenses FOR UPDATE
      USING ((SELECT auth.uid()) = user_id)
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'expenses' AND policyname = 'expenses_delete_own'
  ) THEN
    CREATE POLICY "expenses_delete_own"
      ON public.expenses FOR DELETE
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

-- Incomes policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'incomes' AND policyname = 'incomes_select_own'
  ) THEN
    CREATE POLICY "incomes_select_own"
      ON public.incomes FOR SELECT
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'incomes' AND policyname = 'incomes_insert_own'
  ) THEN
    CREATE POLICY "incomes_insert_own"
      ON public.incomes FOR INSERT
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'incomes' AND policyname = 'incomes_update_own'
  ) THEN
    CREATE POLICY "incomes_update_own"
      ON public.incomes FOR UPDATE
      USING ((SELECT auth.uid()) = user_id)
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'incomes' AND policyname = 'incomes_delete_own'
  ) THEN
    CREATE POLICY "incomes_delete_own"
      ON public.incomes FOR DELETE
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END
$$;