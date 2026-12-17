# 활동로그

공모전·근로·장학금 기록, 금액(세금 포함) 정산, 증빙 파일을 한곳에 모으고, 수상 내역은 공개 포트폴리오로 보여주는 웹앱.

- `/` 공개 포트폴리오 (수상명·결과만, 금액과 증빙은 안 보임)
- `/admin` 대시보드 · `/admin/activities` 활동 목록 · `/admin/money` 정산 (로그인 필요)

React + Vite + TypeScript, Supabase(DB·파일·로그인), Vercel 배포.

## 바로 실행 (데모 모드)

```
npm install
npm run dev
```

http://localhost:5173/admin 에서 샘플 데이터로 돌아가요. Supabase를 연결하기 전에는 **새로고침하면 고친 내용이 사라져요.**

## Supabase 연결 (실제로 저장하기)

1. https://supabase.com 에서 새 프로젝트 만들기 (무료 플랜)
2. **SQL Editor**에 [`supabase/schema.sql`](supabase/schema.sql) 전체를 붙여넣고 Run
3. **Authentication > Users > Add user > Create new user**로 본인 이메일·비밀번호 계정 만들기 ("Auto Confirm User" 체크)
4. **Authentication > Sign In / Providers**에서 "Allow new users to sign up" 끄기 (다른 사람이 가입 못 하게)
5. `.env.example`을 `.env`로 복사하고 **Settings > API**의 Project URL과 anon key 넣기
6. `npm run dev` → `/login`에서 이메일·비밀번호로 로그인
7. 활동 목록이 비어 있으면 **메모 데이터 불러오기** 버튼으로 샘플 데이터를 한 번에 넣을 수 있어요 (입금일은 2026-12-17로 들어가니 실제 날짜로 고치세요)

## 배포 (Vercel)

GitHub에 올린 뒤 Vercel에서 import → Environment Variables에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 넣고 Deploy.

## 고칠 곳

- 샘플 데이터: `src/seed.ts`의 예시 목록. `src/seed.local.ts`를 만들어 `rows`를 내보내면 그걸 대신 써요 (git에 안 올라감)

- 공개 페이지 이름·소개: `src/pages/Portfolio.tsx` 맨 위 `NAME`, `INTRO`
- 세금 계산: `src/calc.ts` (테스트: `npm test`)

## 보안 구조

- 모든 테이블에 RLS: 로그인한 본인 데이터만 읽고 씀
- 공개 페이지는 `public_awards`, `public_stats` 두 뷰만 읽음 (제목·분류·학기·수상명, 개수만 노출)
- 증빙 파일은 비공개 버킷, 볼 때마다 1시간짜리 임시 주소 발급
