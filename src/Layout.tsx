import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, NavLink, Outlet, useOutletContext } from 'react-router-dom'
import { demo, getSession, loadAll, onAuthChange, signOut, type Data } from './api.ts'
import { currentSemester, errText } from './util.ts'

export interface Ctx {
  data: Data
  reload: () => Promise<void>
  /** 저장·삭제를 감싸서 실패하면 화면 위에 이유를 띄워요. */
  run: (fn: () => Promise<unknown>) => Promise<void>
  semester: string
  setSemester: (s: string) => void
  semesters: string[]
}
export const useCtx = () => useOutletContext<Ctx>()

export function Layout() {
  const [session, setSession] = useState<unknown>(undefined)
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [semester, setSemester] = useState(currentSemester)

  useEffect(() => {
    getSession().then(setSession)
    return onAuthChange(setSession)
  }, [])

  const reload = useCallback(async () => {
    try { setData(await loadAll()) } catch (e) { setErr(errText(e)) }
  }, [])
  useEffect(() => { if (session) reload() }, [session, reload])

  // 데이터가 없어도 이번 학기는 항상 목록에 있어요 (새 학기가 시작되면 자동으로 넘어감).
  const semesters = useMemo(() => [...new Set([currentSemester(), ...(data?.activities.map((a) => a.semester) ?? [])])].sort().reverse(), [data])

  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setErr('')
    try { await fn() } catch (e) { setErr(errText(e)) }
    await reload()
  }, [reload])

  if (session === undefined) return null
  if (!session) return <Navigate to="/login" replace />

  return (
    <div className="shell">
      <nav className="nav" aria-label="주 메뉴">
        <div className="brand">활동로그</div>
        <NavLink to="/admin" end>대시보드</NavLink>
        <NavLink to="/admin/activities">활동 목록</NavLink>
        <NavLink to="/admin/money">정산</NavLink>
        <a href="/" target="_blank" rel="noreferrer">공개 포트폴리오 ↗</a>
        <div className="spacer" />
        {!demo && <button className="link" style={{ padding: '10px 12px', minHeight: 44 }} onClick={() => signOut()}>로그아웃</button>}
      </nav>
      <main className="page">
        {demo && <div className="demo">데모 모드예요. 샘플 데이터로 돌아가고, 고친 내용은 새로고침하면 사라져요. 저장하려면 README대로 Supabase를 연결하세요.</div>}
        {err && <div className="err" role="alert">저장하지 못했어요: {err}</div>}
        {data ? <Outlet context={{ data, reload, run, semester, setSemester, semesters } satisfies Ctx} /> : !err && <p className="muted">불러오는 중…</p>}
      </main>
    </div>
  )
}

export function SemesterSelect() {
  const { semester, setSemester, semesters } = useCtx()
  return (
    <label className="bar" style={{ fontSize: 14, color: 'var(--muted)' }}>
      학기
      <select className="f" style={{ width: 'auto' }} value={semester} onChange={(e) => setSemester(e.target.value)}>
        {semesters.map((s) => <option key={s}>{s}</option>)}
        <option value="">전체</option>
      </select>
    </label>
  )
}
