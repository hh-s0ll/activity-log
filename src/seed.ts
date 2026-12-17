import type { Activity, Payment } from './types.ts'
import { S, fixed, hourly, type P, type Row } from './seedKit.ts'

// 공개 저장소용 예시 데이터. src/seed.local.ts(실제 데이터, git 제외)가 있으면 그걸 써요.
const example: Row[] = [
  ['교내 근로장학', '근로', '완료', {}, [hourly(60, true)]],
  ['학과 행사 근로', '근로', '완료', {}, [fixed(30000, true, { label: '사전 교육' }), hourly(8, true, '근로')]],
  ['멘토링 프로그램', '근로', '제출', {}, [hourly(30)]],
  ['학습공동체 스터디', '장학·지원금', '완료', {}, [fixed(100000, true)]],
  ['비교과 포인트 장학금', '장학·지원금', '준비', { deadline: '2026-12-26' }, [fixed(150000)]],
  ['창업동아리 지원금', '장학·지원금', '제출', {}, [fixed(100000)]],
  ['취업 프로그램 후기 공모전', '교내 공모전', '완료', { result: '수상', award_name: '최우수상', is_public: true }, [fixed(500000, true, { taxed: true })]],
  ['모의면접 경진대회', '교내 공모전', '완료', { result: '수상', award_name: '장려상', is_public: true }, [fixed(200000, true)]],
  ['진로 로드맵 공모전', '교내 공모전', '완료', { result: '수상', award_name: '우수상', is_public: true }, [fixed(300000, true)]],
  ['AI 아이디어 경진대회', '교내 공모전', '제출', { deadline: '2026-11-20' }, []],
  ['공공데이터 분석 공모전', '교외 공모전', '제출', {}, []],
  ['교통 데이터 분석 경진대회', '교외 공모전', '제출', { deadline: '2026-10-30' }, []],
]

const local = import.meta.glob<{ rows: Row[] }>('./seed.local.ts', { eager: true })['./seed.local.ts']
const rows = local?.rows ?? example

export function seed(): { activities: Activity[]; payments: Payment[] } {
  const activities: Activity[] = []
  const payments: Payment[] = []
  for (const [title, category, status, extra, ps] of rows) {
    const a: Activity = { id: crypto.randomUUID(), title, category, semester: S, status, result: null, award_name: null, deadline: null, announce_date: null, link: null, memo: null, is_public: false, ...extra }
    activities.push(a)
    for (const p of ps) payments.push(newPayment(a.id, p))
  }
  return { activities, payments }
}

export function newPayment(activity_id: string, p: P = {}): Payment {
  return { id: crypto.randomUUID(), activity_id, label: '', kind: 'fixed', amount: 0, minutes: 0, hourly_rate: 10320, taxed: false, tax_rate: 4.4, net_override: null, paid_at: null, ...p }
}
