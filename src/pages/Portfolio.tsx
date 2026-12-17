import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadPublic, type PublicData } from '../api.ts'
import { errText } from '../util.ts'

// 공개 페이지 맨 위에 나오는 이름과 소개. 여기만 고치면 돼요.
const NAME = '안해솔'
const INTRO = '한신대학교 AI·SW학과 3학년. 데이터와 AI로 문제를 풀어보는 공모전에 꾸준히 도전하고 있어요.'

export function Portfolio() {
  const [d, setD] = useState<PublicData | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { loadPublic().then(setD, (e) => setErr(errText(e))) }, [])

  return (
    <div style={{ background: 'var(--surface)', minHeight: '100vh' }}>
      <header style={{ borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: '8px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700 }}>{NAME}</span>
          <Link to="/admin" style={{ fontSize: 14, minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>관리 페이지 로그인</Link>
        </div>
      </header>
      <main style={{ maxWidth: 960, margin: '0 auto', padding: '64px 24px 80px', display: 'flex', flexDirection: 'column', gap: 56 }}>
        <section className="stack" style={{ '--gap': '16px' } as React.CSSProperties}>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--acc)' }}>활동 · 수상 기록</p>
          <h1 style={{ fontSize: 44, lineHeight: 1.25 }}>{NAME}</h1>
          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.6, color: 'var(--ink2)', maxWidth: 620 }}>{INTRO}</p>
        </section>
        {err && <div className="err" role="alert">불러오지 못했어요: {err}</div>}
        {d && (
          <>
            <section aria-label="요약" className="grid" style={{ '--min': '180px' } as React.CSSProperties}>
              {[[d.stats.awards, '수상'], [d.stats.contests, '참여한 공모전 · 경진대회'], [d.stats.activities, '전체 활동']].map(([n, l]) => (
                <div key={l} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 24 }}>
                  <div className="num" style={{ fontSize: 40, fontWeight: 700 }}>{n}</div>
                  <div className="muted" style={{ fontSize: 15, marginTop: 4 }}>{l}</div>
                </div>
              ))}
            </section>
            <section>
              <h2 style={{ fontSize: 24, marginBottom: 16 }}>수상</h2>
              {d.awards.length === 0 && <p className="muted">아직 공개한 수상 내역이 없어요.</p>}
              {d.awards.map((a) => (
                <div key={a.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(90px, 140px) minmax(0, 1fr)', gap: 24, padding: '20px 0', borderTop: '1px solid var(--border)' }}>
                  <div className="muted" style={{ fontSize: 14 }}>{a.semester.replace('-', ' · ')}학기</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 600 }}>{a.title}</div>
                      <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>{a.category.replace(' 공모전', '')}</div>
                    </div>
                    <span className="chip c-제출" style={{ alignSelf: 'start', fontSize: 14, padding: '4px 10px' }}>{a.award_name || a.result}</span>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  )
}
