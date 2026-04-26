-- Mini X: posts テーブルと Row Level Security (RLS) ポリシー
-- Supabase ダッシュボードの SQL Editor で実行してください。

create table if not exists public.posts (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  author_email text,
  content     text not null check (char_length(content) between 1 and 280),
  created_at  timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);

-- RLS を有効化
alter table public.posts enable row level security;

-- 既存ポリシーをいったんクリア（再実行用）
drop policy if exists "posts_select_all"     on public.posts;
drop policy if exists "posts_insert_own"     on public.posts;
drop policy if exists "posts_delete_own"     on public.posts;

-- 全ユーザーが投稿を閲覧可能
create policy "posts_select_all"
  on public.posts for select
  using (true);

-- 認証済みユーザーは自分の投稿だけ作成可能
create policy "posts_insert_own"
  on public.posts for insert
  with check (auth.uid() = user_id);

-- 自分の投稿だけ削除可能
create policy "posts_delete_own"
  on public.posts for delete
  using (auth.uid() = user_id);
