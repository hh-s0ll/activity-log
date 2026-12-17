import { createClient, type Session } from '@supabase/supabase-js'
import type { Activity, Evidence, EvidenceKind, Payment } from './types.ts'
import { seed } from './seed.ts'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Supabase 주소가 없으면 데모 모드: 메모 데이터로 화면만 돌려보고, 새로고침하면 사라져요. */
export const demo = !url || !key
const sb = demo ? null! : createClient(url!, key!)

export interface Data { activities: Activity[]; payments: Payment[]; evidence: Evidence[] }
type Table = keyof Data

// shortcut: 데모 데이터는 메모리에만 있어요. 데모를 계속 쓸 거면 localStorage로 바꾸면 돼요.
const mem: Data = { ...seed(), evidence: [] }
const blobs = new Map<string, string>()

const check = <T>({ data, error }: { data: T; error: unknown }) => {
  if (error) throw error
  return data
}

export async function loadAll(): Promise<Data> {
  if (demo) return structuredClone(mem)
  const [activities, payments, evidence] = await Promise.all(
    (['activities', 'payments', 'evidence'] as const).map(async (t) => check(await sb.from(t).select('*').order('created_at'))),
  )
  return { activities, payments, evidence } as Data
}

export async function save<T extends Table>(table: T, row: Data[T][number]) {
  if (demo) {
    const list = mem[table] as { id: string }[]
    const i = list.findIndex((r) => r.id === row.id)
    i < 0 ? list.push(structuredClone(row)) : (list[i] = structuredClone(row))
    return
  }
  check(await sb.from(table).upsert(row as never))
}

export async function saveMany<T extends Table>(table: T, rows: Data[T]) {
  if (demo) return void (rows as { id: string }[]).forEach((r) => save(table, r as Data[T][number]))
  check(await sb.from(table).insert(rows as never))
}

export async function remove(table: Table, id: string) {
  // 활동·입금 건을 지우면 붙어 있던 증빙 파일도 저장소에서 같이 지워요.
  const all = demo ? mem.evidence : ((await loadAll()).evidence)
  const files = all.filter((e) => (table === 'activities' ? e.activity_id : table === 'payments' ? e.payment_id : e.id) === id)
  if (demo) {
    mem.evidence = mem.evidence.filter((e) => !files.includes(e))
    if (table === 'activities') mem.payments = mem.payments.filter((p) => p.activity_id !== id)
    ;(mem[table] as { id: string }[]) = (mem[table] as { id: string }[]).filter((r) => r.id !== id)
    return
  }
  if (files.length) check(await sb.storage.from('evidence').remove(files.map((f) => f.path)))
  if (table === 'payments' && files.length) check(await sb.from('evidence').delete().in('id', files.map((f) => f.id)))
  check(await sb.from(table).delete().eq('id', id))
}

export async function uploadEvidence(file: File, activity_id: string, payment_id: string | null, kind: EvidenceKind) {
  const id = crypto.randomUUID()
  const ev: Evidence = { id, activity_id, payment_id, kind, name: file.name, path: '' }
  if (demo) {
    ev.path = id
    blobs.set(id, URL.createObjectURL(file))
    mem.evidence.push(ev)
    return
  }
  const { data } = await sb.auth.getUser()
  // 저장소 경로에는 한글·공백이 안 되는 경우가 있어 확장자만 남겨요. 원래 이름은 name에 있어요.
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin'
  ev.path = `${data.user!.id}/${id}.${ext}`
  check(await sb.storage.from('evidence').upload(ev.path, file, { contentType: file.type }))
  check(await sb.from('evidence').insert(ev))
}

/** 비공개 파일이라 1시간짜리 임시 주소를 받아서 보여줘요. */
export async function fileUrl(path: string) {
  if (demo) return blobs.get(path) ?? ''
  return check(await sb.storage.from('evidence').createSignedUrl(path, 3600))!.signedUrl
}

export interface PublicData {
  awards: Pick<Activity, 'id' | 'title' | 'category' | 'semester' | 'award_name' | 'result' | 'announce_date'>[]
  stats: { awards: number; contests: number; activities: number; semesters: number }
}

export async function loadPublic(): Promise<PublicData> {
  if (demo) {
    const a = mem.activities
    return {
      awards: a.filter((x) => x.is_public && (x.result === '수상' || x.result === '선정')),
      stats: {
        awards: a.filter((x) => x.result === '수상').length,
        contests: a.filter((x) => x.category.endsWith('공모전')).length,
        activities: a.length,
        semesters: new Set(a.map((x) => x.semester)).size,
      },
    }
  }
  const [awards, stats] = await Promise.all([
    sb.from('public_awards').select('*').order('semester', { ascending: false }).then(check),
    sb.from('public_stats').select('*').single().then(check),
  ])
  return { awards, stats } as PublicData
}

export async function getSession(): Promise<Session | 'demo' | null> {
  if (demo) return 'demo'
  return (await sb.auth.getSession()).data.session
}
export function onAuthChange(cb: (s: Session | null) => void) {
  if (demo) return () => {}
  const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s))
  return () => data.subscription.unsubscribe()
}
export async function signIn(email: string, password: string) {
  // 가입은 Supabase에서 막아두고, 대시보드에서 만든 본인 계정만 써요.
  const { error } = await sb.auth.signInWithPassword({ email, password })
  if (error) throw error
}
export async function signOut() {
  if (!demo) await sb.auth.signOut()
}
