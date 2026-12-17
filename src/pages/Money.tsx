import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fileUrl, remove, save, uploadEvidence } from '../api.ts'
import { calc, won } from '../calc.ts'
import { SemesterSelect, useCtx } from '../Layout.tsx'
import { newPayment } from '../seed.ts'
import { CATEGORIES, EVIDENCE_KINDS, type Activity, type Evidence, type EvidenceKind, type Payment } from '../types.ts'
import { bySemester } from '../util.ts'

export function Money() {
  const { data, semester, run } = useCtx()
  const [params] = useSearchParams()
  const focus = params.get('focus')
  const [view, setView] = useState<'all' | 'unpaid' | 'missing'>('all')
  const [cat, setCat] = useState('')
  const [adding, setAdding] = useState('')

  const d = bySemester(data, semester)
  const paid = d.payments.filter((p) => p.paid_at)
  // 대시보드와 같은 기준: 아직 '준비'인 활동의 금액은 받을 돈에 넣지 않아요.
  const prep = new Set(d.activities.filter((a) => a.status === '준비').map((a) => a.id))
  const unpaid = d.payments.filter((p) => !p.paid_at && !prep.has(p.activity_id))
  const total = (ps: Payment[], k: 'gross' | 'tax' | 'net') => ps.reduce((s, p) => s + calc(p)[k], 0)

  const cards = d.activities
    .map((a) => ({ a, ps: d.payments.filter((p) => p.activity_id === a.id), ev: d.evidence.filter((e) => e.activity_id === a.id) }))
    .filter((c) => c.ps.length > 0 || c.a.id === focus)
  const isMissing = (c: (typeof cards)[number]) => c.ev.length === 0 && c.ps.some((p) => p.paid_at)
  const shown = cards.filter((c) => (!cat || c.a.category === cat) && (view === 'all' || (view === 'unpaid' ? c.ps.some((p) => !p.paid_at) : isMissing(c))))

  useEffect(() => { if (focus) document.getElementById(`m-${focus}`)?.scrollIntoView({ block: 'start' }) }, [focus])

  return (
    <>
      <div className="head">
        <div><h1>정산</h1><p>돈과 증빙만 모아 보는 곳 · {semester || '전체'}</p></div>
        <div className="bar">
          <SemesterSelect />
          <label><span className="sr">입금 건을 추가할 활동</span>
            <select className="f" style={{ width: 'auto', maxWidth: 260 }} value={adding} onChange={(e) => setAdding(e.target.value)}>
              <option value="">활동 선택…</option>
              {d.activities.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </select>
          </label>
          <button className="btn" disabled={!adding} onClick={() => run(() => save('payments', newPayment(adding))).then(() => setAdding(''))}>+ 입금 건 추가</button>
        </div>
      </div>

      <div className="card grid" style={{ padding: 0, gap: 0, '--min': '180px' } as React.CSSProperties}>
        {[
          ['받은 돈 (세전)', won(total(paid, 'gross')), ''],
          ['세금', (total(paid, 'tax') ? '−' : '') + won(total(paid, 'tax')), 'warn'],
          ['받은 돈 (세후)', won(total(paid, 'net')), 'ok'],
          ['받을 돈 (입금 전)', won(total(unpaid, 'net')), ''],
        ].map(([l, v, c]) => (
          <div key={l} style={{ padding: '18px 20px' }}><div className="muted" style={{ fontSize: 13 }}>{l}</div><div className={`num ${c}`} style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>{v}원</div></div>
        ))}
      </div>

      <div className="bar">
        <div className="seg" role="group" aria-label="빠른 필터">
          <button aria-pressed={view === 'all'} onClick={() => setView('all')}>전체</button>
          <button aria-pressed={view === 'unpaid'} onClick={() => setView('unpaid')}>입금 전 {cards.filter((c) => c.ps.some((p) => !p.paid_at)).length}</button>
          <button aria-pressed={view === 'missing'} onClick={() => setView('missing')} style={{ color: 'var(--warn)' }}>증빙 없음 {cards.filter(isMissing).length}</button>
        </div>
        <label><span className="sr">분류</span><select className="f" style={{ width: 'auto' }} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">분류 전체</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>

      {shown.length === 0 && <p className="muted">해당하는 항목이 없어요.</p>}
      <div className="grid" style={{ '--min': '420px', alignItems: 'stretch' } as React.CSSProperties}>
        {shown.map(({ a, ps, ev }) => (
          <section key={a.id} id={`m-${a.id}`} className="card stack" style={{ '--gap': '14px', scrollMarginTop: 16, outline: a.id === focus ? '2px solid var(--acc)' : undefined } as React.CSSProperties}>
            <div className="row" style={{ padding: 0, alignItems: 'start' }}>
              <div><div className="muted" style={{ fontSize: 13 }}>{[a.category, a.award_name].filter(Boolean).join(' · ')}</div><h2 style={{ fontSize: 18, marginTop: 4 }}>{a.title}</h2></div>
              {ps.length > 0 && (ps.every((p) => p.paid_at) ? <span className="chip c-완료">입금 완료</span> : <span className="chip c-제출">입금 전</span>)}
            </div>
            {ps.map((p) => (
              <PaymentEditor key={p.id} p={p} onSave={(x) => run(() => save('payments', x))}
                onDelete={() => confirm('이 입금 건을 지울까요? 되돌릴 수 없어요.') && run(() => remove('payments', p.id))} />
            ))}
            <button className="link" onClick={() => run(() => save('payments', newPayment(a.id)))}>+ 이 활동에 입금 건 추가</button>
            {ps.length > 1 && <div className="row num" style={{ borderTop: '1px solid var(--divider)', paddingTop: 10 }}><b>합계</b><b style={{ fontSize: 20 }}>{won(total(ps, 'net'))}원</b></div>}
            {/* 증빙 칸은 카드 맨 아래에 붙여서, 같은 줄 카드끼리 높이와 위치가 맞아요. */}
            <div style={{ marginTop: 'auto' }}><EvidenceBox a={a} ev={ev} missing={ev.length === 0 && ps.some((p) => p.paid_at)} /></div>
          </section>
        ))}
      </div>
    </>
  )
}

function PaymentEditor({ p, onSave, onDelete }: { p: Payment; onSave: (p: Payment) => void; onDelete: () => void }) {
  const [x, setX] = useState(p)
  useEffect(() => setX(p), [p])
  const m = calc(x)
  const edit = (patch: Partial<Payment>) => setX((v) => ({ ...v, ...patch }))
  const commit = (patch: Partial<Payment> = {}) => { const v = { ...x, ...patch }; setX(v); onSave(v) }
  // 숫자 칸: 입력 중엔 화면만 바꾸고, 칸을 벗어날 때 저장해요.
  const num = (v: string) => Math.max(0, Math.floor(Number(v.replace(/[^\d]/g, '')) || 0))
  const h = Math.floor(x.minutes / 60), mi = x.minutes % 60

  const name = x.label || (x.kind === 'hourly' ? `${h}시간${mi ? ` ${mi}분` : ''} × ${won(x.hourly_rate)}원` : '금액')

  return (
    // 평소엔 한 줄 요약, 눌러야 입력칸이 펼쳐져요. 금액이 비어 있는 새 입금 건은 펼친 채로 시작해요.
    <details className="pay" open={!p.amount && !p.minutes}>
      <summary>
        <span className="stack" style={{ '--gap': '2px', minWidth: 0 } as React.CSSProperties}>
          <span style={{ fontWeight: 600 }}>{name}</span>
          <span className="muted" style={{ fontSize: 13 }}>{x.paid_at ? `${x.paid_at} 입금` : '입금 전'}{m.tax > 0 && <span className="warn"> · 세금 −{won(m.tax)}원</span>}</span>
        </span>
        <b className="num" style={{ fontSize: 18 }}>{won(m.net)}원</b>
      </summary>
      <div className="stack" style={{ '--gap': '12px', paddingTop: 12 } as React.CSSProperties}>
      <div className="two">
        <label className="lbl">항목명<input className="f" placeholder="예: 상금, 근로" value={x.label} onChange={(e) => edit({ label: e.target.value })} onBlur={() => commit()} /></label>
        <label className="lbl">계산 방식<select className="f" value={x.kind} onChange={(e) => commit({ kind: e.target.value as Payment['kind'] })}><option value="fixed">고정 금액</option><option value="hourly">시간 × 시급</option></select></label>
      </div>
      {x.kind === 'fixed' ? (
        <label className="lbl">금액 (세전, 원)<input className="f num" inputMode="numeric" value={won(x.amount)} onChange={(e) => edit({ amount: num(e.target.value) })} onBlur={() => commit()} /></label>
      ) : (
        <div className="bar" style={{ alignItems: 'end' }}>
          <label className="lbl">시간<input className="f num" inputMode="numeric" style={{ width: 80 }} value={h} onChange={(e) => edit({ minutes: num(e.target.value) * 60 + mi })} onBlur={() => commit()} /></label>
          <label className="lbl">분<input className="f num" inputMode="numeric" style={{ width: 72 }} value={mi} onChange={(e) => edit({ minutes: h * 60 + Math.min(59, num(e.target.value)) })} onBlur={() => commit()} /></label>
          <span className="muted" style={{ paddingBottom: 12 }}>×</span>
          <label className="lbl">시급 (원)<input className="f num" inputMode="numeric" style={{ width: 110 }} value={won(x.hourly_rate)} onChange={(e) => edit({ hourly_rate: num(e.target.value) })} onBlur={() => commit()} /></label>
        </div>
      )}
      <div className="taxbox">
        <label className="check" style={{ fontWeight: 600 }}><input type="checkbox" checked={x.taxed} onChange={(e) => commit({ taxed: e.target.checked })} />세금 떼임</label>
        {x.taxed && (
          <div className="bar" style={{ alignItems: 'end' }}>
            <label className="lbl">세율 (%)<input className="f num" inputMode="decimal" style={{ width: 100 }} value={x.tax_rate}
              onChange={(e) => edit({ tax_rate: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} onBlur={() => commit()} /></label>
            <span className="num" style={{ fontSize: 14, paddingBottom: 12 }}>{won(m.gross)} × {x.tax_rate}% = <b className="warn">{won(m.tax)}원</b></span>
          </div>
        )}
      </div>
      <div className="two">
        <label className="lbl">통장 실수령액 (다르면 입력)<input className="f num" inputMode="numeric" placeholder={won(m.gross - (x.net_override == null ? m.tax : 0))}
          value={x.net_override == null ? '' : won(x.net_override)} onChange={(e) => edit({ net_override: e.target.value.trim() ? num(e.target.value) : null })} onBlur={() => commit()} /></label>
        <label className="lbl">입금일 (비우면 입금 전)<input className="f" type="date" value={x.paid_at ?? ''} onChange={(e) => commit({ paid_at: e.target.value || null })} /></label>
      </div>
      <div>
        <div className="row num"><span className="muted">세전</span><span>{won(m.gross)}원</span></div>
        {m.tax !== 0 && <div className="row num"><span className="muted">세금</span><span className="warn">−{won(m.tax)}원</span></div>}
        <div className="row num" style={{ borderTop: '1px solid var(--divider)', paddingTop: 10 }}><b>실수령액</b><span style={{ fontSize: 22, fontWeight: 700 }}>{won(m.net)}원</span></div>
        {m.tax < 0 && <div className="warn" style={{ fontSize: 13 }}>실수령액이 세전 금액보다 커요. 금액을 확인해 주세요.</div>}
      </div>
      <button className="link" style={{ color: 'var(--warn)', alignSelf: 'start' }} onClick={onDelete}>이 입금 건 삭제</button>
      </div>
    </details>
  )
}

const isImage = (name: string) => /\.(png|jpe?g|gif|webp|heic|bmp)$/i.test(name)

export function EvidenceBox({ a, ev, missing, defaultKind = '입금 내역' }: { a: Activity; ev: Evidence[]; missing: boolean; defaultKind?: EvidenceKind }) {
  const { run } = useCtx()
  const [kind, setKind] = useState<EvidenceKind>(defaultKind)
  const [over, setOver] = useState(false)
  const upload = (files: FileList | null) => files?.length && run(async () => { for (const f of files) await uploadEvidence(f, a.id, null, kind) })

  return (
    <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
      <div className={missing ? 'warn' : 'muted'} style={{ fontSize: 13, fontWeight: missing ? 600 : 400 }}>{missing ? '⚠ 증빙 없음' : `증빙 ${ev.length}`}</div>
      {ev.length > 0 && <div className="thumbs">{ev.map((e) => <Thumb key={e.id} e={e} />)}</div>}
      <div className="bar">
        <label><span className="sr">증빙 종류</span><select className="f" style={{ width: 'auto' }} value={kind} onChange={(e) => setKind(e.target.value as EvidenceKind)}>{EVIDENCE_KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
      </div>
      <label className={`drop${missing ? ' missing' : ''}${over ? ' over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files) }}>
        <input type="file" multiple accept="image/*,application/pdf" className="sr" onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
        파일을 끌어다 놓거나 눌러서 선택 · 휴대폰은 사진 촬영
      </label>
    </div>
  )
}

function Thumb({ e }: { e: Evidence }) {
  const { run } = useCtx()
  const [src, setSrc] = useState('')
  useEffect(() => { if (isImage(e.name)) fileUrl(e.path).then(setSrc, () => {}) }, [e])
  const open = async () => { const w = window.open('', '_blank'); const u = await fileUrl(e.path); if (w) w.location.href = u }

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" className="thumb" style={{ border: 'none', width: '100%', cursor: 'pointer', font: 'inherit' }} onClick={open} aria-label={`${e.kind} ${e.name} 크게 보기`}>
        {src ? <img src={src} alt="" /> : <><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>{e.name}</>}
        <span className="cap">{e.kind}</span>
      </button>
      <button type="button" aria-label={`${e.name} 삭제`} onClick={() => confirm(`"${e.name}"을(를) 지울까요? 되돌릴 수 없어요.`) && run(() => remove('evidence', e.id))}
        style={{ position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, border: 'none', background: 'rgba(23,21,31,.72)', color: '#fff', cursor: 'pointer' }}>×</button>
    </div>
  )
}
