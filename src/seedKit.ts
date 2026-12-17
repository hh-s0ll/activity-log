import type { Activity, Category, Payment, Status } from './types.ts'

// 데모 데이터를 만드는 도구. 입금일은 넣은 날(2026-12-17)로 표시해요.
export const PAID = '2026-12-17'
export const S = '2026-2'

export type P = Partial<Payment>
export type Row = [title: string, category: Category, status: Status, extra: Partial<Activity>, payments: P[]]

export const fixed = (amount: number, paid = false, more: P = {}): P => ({ kind: 'fixed', amount, paid_at: paid ? PAID : null, ...more })
export const hourly = (hours: number, paid = false, label = ''): P => ({ kind: 'hourly', minutes: Math.round(hours * 60), hourly_rate: 10320, paid_at: paid ? PAID : null, label })
