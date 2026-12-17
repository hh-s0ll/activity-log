import type { Data } from './api.ts'

export const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD, 내 컴퓨터 시간대 기준

/** 오늘부터 마감일까지 남은 날. 지났으면 음수. */
export function dday(date: string) {
  return Math.round((Date.parse(date) - Date.parse(today())) / 86400000)
}

export const hours = (minutes: number) => +(minutes / 60).toFixed(1)
export const md = (date: string | null) => (date ? `${+date.slice(5, 7)}/${+date.slice(8, 10)}` : '—')
export const errText = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e))

/** 학기 하나로 거른 데이터. 입금·증빙은 그 학기 활동에 붙은 것만. */
export function bySemester(d: Data, semester: string): Data {
  const activities = semester ? d.activities.filter((a) => a.semester === semester) : d.activities
  const ids = new Set(activities.map((a) => a.id))
  return { activities, payments: d.payments.filter((p) => ids.has(p.activity_id)), evidence: d.evidence.filter((e) => ids.has(e.activity_id)) }
}
