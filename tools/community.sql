-- 커뮤니티 표 (Supabase → SQL Editor → New query → 붙여넣고 Run)
-- 글·답글은 누구나 읽고, 로그인한 사람만 쓰고, 자기 것만 지워요(RLS).
-- 이 표가 없으면 앱은 오류 없이 "이 화면에서만" 저장하는 방식으로 동작해요(js/community.js).

create table if not exists public.community_posts (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('질문','후기','코디')),
  body        text not null check (char_length(body) between 10 and 500),
  product_id  text,                      -- data/products.json 의 상품 ID (선택)
  category    text check (category in ('상의','하의','아우터','원피스')),
  size        text check (char_length(size) <= 12),
  author_nick text check (char_length(author_nick) <= 20),
  author_h    numeric check (author_h between 100 and 230),   -- "키·몸무게 함께 보여주기"를 켠 경우만
  author_w    numeric check (author_w between 25 and 200),
  created_at  timestamptz not null default now()
);
alter table public.community_posts enable row level security;
drop policy if exists "커뮤니티 글 읽기" on public.community_posts;
drop policy if exists "로그인하면 글쓰기" on public.community_posts;
drop policy if exists "내 글만 삭제" on public.community_posts;
create policy "커뮤니티 글 읽기"   on public.community_posts for select using (true);
create policy "로그인하면 글쓰기" on public.community_posts for insert with check (owner_id = auth.uid());
create policy "내 글만 삭제"     on public.community_posts for delete using (owner_id = auth.uid());

create table if not exists public.community_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.community_posts(id) on delete cascade,
  parent_id   uuid references public.community_comments(id) on delete cascade,
  to_name     text,
  author_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_nick text check (char_length(author_nick) <= 20),
  author_h    numeric,
  author_w    numeric,
  body        text not null check (char_length(body) between 1 and 300),
  created_at  timestamptz not null default now()
);
alter table public.community_comments enable row level security;
drop policy if exists "커뮤니티 답글 읽기" on public.community_comments;
drop policy if exists "로그인하면 답글 쓰기" on public.community_comments;
drop policy if exists "내 답글만 삭제" on public.community_comments;
create policy "커뮤니티 답글 읽기"   on public.community_comments for select using (true);
create policy "로그인하면 답글 쓰기" on public.community_comments for insert with check (author_id = auth.uid());
create policy "내 답글만 삭제"     on public.community_comments for delete using (author_id = auth.uid());

create index if not exists community_posts_created_idx on public.community_posts (created_at desc);
create index if not exists community_comments_post_idx on public.community_comments (post_id, created_at);
