-- 지식 창고: 원장 1인만 업로드·승인한다. 내담자 정보는 이 DB 에 넣지 않는다.
-- 홈페이지와 같은 Supabase(mantrahome1)를 쓰므로 모든 이름에 kb_ 를 붙인다.
-- 그쪽 마이그레이션 기록과 섞이지 않게 `supabase db push` 대신 SQL Editor 로 적용한다.

-- 허용 계정. 이메일은 저장소에 적지 않고 DB 에 직접 넣는다.
create table kb_owners (email text primary key check (email = lower(email)));
alter table kb_owners enable row level security;
revoke all on kb_owners from anon, authenticated;

-- 구글이 연결된 계정이면서 kb_owners 에 있는 이메일만
-- (provider 는 처음 가입한 방식이라 카카오·이메일로 먼저 가입한 계정이 막힌다. providers 로 확인)
create function kb_is_owner() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() -> 'app_metadata' -> 'providers', '[]'::jsonb) ? 'google'
     and exists(select 1 from kb_owners where email = lower(auth.jwt() ->> 'email'))
$$;
revoke execute on function kb_is_owner() from public, anon;
grant execute on function kb_is_owner() to authenticated;

create table kb_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null check (trim(title) <> ''),
  source_note text not null default '',   -- 저자·연도 등 출처 메모
  created_at timestamptz not null default now()
);

create table kb_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references kb_documents on delete cascade,
  idx int not null,
  content text not null,
  status text not null default 'pending' check (status in ('pending','done','error')),
  error text,
  unique (document_id, idx)
);

create table kb_items (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references kb_documents on delete cascade,
  chunk_id uuid not null references kb_chunks on delete cascade,
  kind text not null check (kind in ('concept','rule','technique')),
  title text not null,
  body text not null,
  applies_when text not null default '',  -- 판정 규칙: 어떤 신호일 때
  caution text not null default '',       -- 한계·반대 근거
  topics text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','approved','rejected')),
  created_at timestamptz not null default now()
);
create index kb_items_status on kb_items (status, created_at);

alter table kb_documents enable row level security;
alter table kb_chunks enable row level security;
alter table kb_items enable row level security;
create policy kb_owner_all on kb_documents for all using (kb_is_owner()) with check (kb_is_owner());
create policy kb_owner_all on kb_chunks for all using (kb_is_owner()) with check (kb_is_owner());
create policy kb_owner_all on kb_items for all using (kb_is_owner()) with check (kb_is_owner());

revoke all on kb_documents, kb_chunks, kb_items from anon;
grant select, insert, update, delete on kb_documents, kb_chunks, kb_items to authenticated;
