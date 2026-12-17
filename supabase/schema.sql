-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 Run.

create table activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  category text not null check (category in ('근로','장학·지원금','교내 공모전','교외 공모전','기타')),
  semester text not null,                       -- 예: 2026-2
  status text not null default '준비' check (status in ('준비','제출','완료')),
  result text check (result in ('수상','선정','미선정')),
  award_name text,                              -- 예: 최우수상
  deadline date,
  announce_date date,
  link text,
  memo text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  activity_id uuid not null references activities on delete cascade,
  label text not null default '',
  kind text not null default 'fixed' check (kind in ('fixed','hourly')),
  amount integer not null default 0 check (amount >= 0),          -- 고정 금액 (원)
  minutes integer not null default 0 check (minutes >= 0),        -- 시간×시급용, 분 단위
  hourly_rate integer not null default 0 check (hourly_rate >= 0),
  taxed boolean not null default false,
  tax_rate numeric(5,2) not null default 4.4 check (tax_rate between 0 and 100),
  net_override integer check (net_override >= 0),                 -- 통장에 찍힌 실수령액
  paid_at date,                                                   -- 비어 있으면 입금 전
  created_at timestamptz not null default now()
);

create table evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  activity_id uuid not null references activities on delete cascade,
  payment_id uuid references payments on delete set null,
  kind text not null default '기타' check (kind in ('입금 내역','상장','확인서','기타')),
  name text not null,
  path text not null,                                             -- storage 경로: <user_id>/<uuid>-<파일명>
  created_at timestamptz not null default now()
);

-- 본인 데이터만 읽고 쓰기
alter table activities enable row level security;
alter table payments enable row level security;
alter table evidence enable row level security;
-- 새 테이블 자동 API 권한을 꺼둔 프로젝트에서도 동작하도록 직접 허용 (읽기·쓰기 범위는 위 RLS가 막아요)
grant select, insert, update, delete on activities, payments, evidence to authenticated;
create policy own on activities for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on payments for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on evidence for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 공개 포트폴리오: 금액·메모·증빙 없이 이 두 뷰만 누구나 읽기 가능.
-- 뷰는 소유자 권한으로 돌아서 RLS를 건너뛰고, 아래 컬럼만 노출해요.
create view public_awards as
  select id, title, category, semester, award_name, result, announce_date
  from activities
  where is_public and result in ('수상','선정');

create view public_stats as
  select
    count(*) filter (where result = '수상')                       as awards,
    count(*) filter (where category in ('교내 공모전','교외 공모전')) as contests,
    count(*)                                                       as activities,
    count(distinct semester)                                       as semesters
  from activities;

grant select on public_awards, public_stats to anon, authenticated;

-- 증빙 파일: 비공개 버킷, 본인 폴더(<user_id>/...)만 접근
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false);
create policy evidence_own on storage.objects for all to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = auth.uid()::text);
