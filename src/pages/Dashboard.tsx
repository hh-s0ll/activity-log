import { Link } from 'react-router-dom'
import { calc, won } from '../calc.ts'
import { SemesterSelect, useCtx } from '../Layout.tsx'
import { CATEGORIES, STATUSES } from '../types.ts'
import { bySemester, dday, hours, md } from '../util.ts'

export function Dashboard() {
  const { data, semester } = useCtx()
  const d = bySemester(data, semester)
  const act = new Map(d.activities.map((a) => [a.id, a]))

  const paid = d.payments.filter((p) => p.paid_at)
  const sum = (ps: typeof paid, k: 'gross' | 'tax' | 'net') => ps.reduce((s, p) => s + calc(p)[k], 0)
  const pending = d.payments.filter((p) => !p.paid_at && act.get(p.activity_id)?.status !== '준비')
  const awards = d.activities.filter((a) => a.result === '수상')
  const waiting = d.activities.filter((a) => a.status === '제출' && a.category.endsWith('공모전') && !a.result)
  const hourly = d.payments.filter((p) => p.kind === 'hourly')

  const byCat = CATEGORIES.map((c) => ({ c, v: sum(paid.filter((p) => act.get(p.activity_id)?.category === c), 'gross') })).filter((x) => x.v > 0 || x.c !== '기타')
  const max = Math.max(1, ...byCat.map((x) => x.v))

  const todo = d.activities.filter((a) => a.status === '준비').sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'))
  const withFiles = new Set(d.evidence.map((e) => e.activity_id))
  const missing = d.activities.filter((a) => a.status === '완료' && paid.some((p) => p.activity_id === a.id) && !withFiles.has(a.id))

  return (
    <>
      <div className="head">
        <div><h1>대시보드</h1><p>{semester ? `${semester}학기` : '전체 학기'}</p></div>
        <div className="bar"><SemesterSelect /><Link className="btn" to="/admin/activities?new=1">+ 활동 추가</Link></div>
      </div>

      <div className="grid">
        <div className="card tile"><div className="label">받은 돈 (세후)</div><div className="big num">{won(sum(paid, 'net'))}<small> 원</small></div><div className="sub num">세전 {won(sum(paid, 'gross'))} · 세금 {won(sum(paid, 'tax'))}</div></div>
        <div className="card tile"><div className="label">받을 돈 (입금 전)</div><div className="big num">{won(sum(pending, 'net'))}<small> 원</small></div><div className="sub">제출·완료했는데 아직 안 들어온 {pending.length}건</div></div>
        <div className="card tile"><div className="label">수상</div><div className="big num">{awards.length}<small> 회</small></div><div className="sub">{awards.map((a) => a.award_name).filter(Boolean).join(' · ') || '—'} · 결과 대기 {waiting.length}</div></div>
        <div className="card tile"><div className="label">근로 · 멘토링 시간</div><div className="big num">{hours(hourly.reduce((s, p) => s + p.minutes, 0))}<small> 시간</small></div><div className="sub">시간 × 시급으로 입력한 {hourly.length}건</div></div>
      </div>

      <div className="grid" style={{ '--min': '380px' } as React.CSSProperties}>
        <section className="card">
          <h2>분류별 받은 돈</h2>
          <p className="muted" style={{ margin: '4px 0 20px', fontSize: 13 }}>세전 기준 · 입금 완료분</p>
          <div className="stack" style={{ '--gap': '16px' } as React.CSSProperties}>
            {byCat.map(({ c, v }) => (
              <div key={c}>
                <div className="row num" style={{ padding: '0 0 6px' }}><span>{c}</span><b>{won(v)}원</b></div>
                <div className="meter" role="img" aria-label={`${c} ${won(v)}원`}>{v > 0 && <div style={{ width: `${(v / max) * 100}%` }} />}</div>
              </div>
            ))}
          </div>
          <div className="bar muted" style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--divider)', gap: 20, fontSize: 14 }}>
            <span>전체 {d.activities.length}건</span>
            {STATUSES.map((s) => <span key={s}>{s} {d.activities.filter((a) => a.status === s).length}</span>)}
          </div>
        </section>

        <section className="card stack">
          <h2>해야 할 일</h2>
          {todo.length === 0 && <p className="muted" style={{ margin: 0 }}>준비 중인 활동이 없어요.</p>}
          {todo.map((a) => {
            const n = a.deadline ? dday(a.deadline) : null
            return (
              <div key={a.id} className={`todo${n != null && n < 0 ? ' late' : ''}`}>
                <span className={`chip ${n != null && n < 0 ? 'c-warn' : 'c-제출'}`}>{n == null ? '날짜 없음' : n < 0 ? '마감 지남' : n === 0 ? 'D-day' : `D-${n}`}</span>
                <span style={{ flex: 1 }}>{a.title}{a.deadline && ` · ${md(a.deadline)} 마감`}</span>
                <Link to={`/admin/activities?edit=${a.id}`}>열기</Link>
              </div>
            )
          })}
          <h3 style={{ marginTop: 12 }}>증빙 누락 <span className="warn">{missing.length}건</span></h3>
          {missing.length === 0 ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>입금된 활동에 증빙이 다 있어요.</p> : (
            <table className="t">
              <thead><tr><th scope="col" style={{ width: '55%' }}>활동</th><th scope="col" className="r" style={{ width: '25%' }}>받은 돈</th><th scope="col" style={{ width: '20%' }}><span className="sr">이동</span></th></tr></thead>
              <tbody>
                {missing.map((a) => (
                  <tr key={a.id}>
                    <th scope="row">{a.title}</th>
                    <td className="r num">{won(sum(paid.filter((p) => p.activity_id === a.id), 'net'))}원</td>
                    <td className="r"><Link to={`/admin/money?focus=${a.id}`}>올리기</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  )
}
