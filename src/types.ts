export const CATEGORIES = ['근로', '장학·지원금', '교내 공모전', '교외 공모전', '기타'] as const
export const STATUSES = ['준비', '제출', '완료'] as const
export const RESULTS = ['수상', '선정', '미선정'] as const
export const EVIDENCE_KINDS = ['입금 내역', '상장', '확인서', '기타'] as const

export type Category = (typeof CATEGORIES)[number]
export type Status = (typeof STATUSES)[number]
export type Result = (typeof RESULTS)[number]
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number]

export interface Activity {
  id: string
  title: string
  category: Category
  semester: string
  status: Status
  result: Result | null
  award_name: string | null
  deadline: string | null // YYYY-MM-DD
  announce_date: string | null
  link: string | null
  memo: string | null
  is_public: boolean
  created_at?: string
}

export interface Payment {
  id: string
  activity_id: string
  label: string
  kind: 'fixed' | 'hourly'
  amount: number
  minutes: number
  hourly_rate: number
  taxed: boolean
  tax_rate: number
  net_override: number | null
  paid_at: string | null
  created_at?: string
}

export interface Evidence {
  id: string
  activity_id: string
  payment_id: string | null
  kind: EvidenceKind
  name: string
  path: string
  created_at?: string
}
