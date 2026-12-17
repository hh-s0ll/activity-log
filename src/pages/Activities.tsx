import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { remove, save, saveMany } from '../api.ts'
import { calc, won } from '../calc.ts'
import { SemesterSelect, useCtx } from '../Layout.tsx'
import { seed } from '../seed.ts'
import { EvidenceBox } from './Money.tsx'
import { CATEGORIES, RESULTS, STATUSES, type Activity, type Evidence } from '../types.ts'
import { bySemester, currentSemester, dday, hours, md } from '../util.ts'

type SortKey = 'title' | 'deadline' | 'net'

export function Activities() {
  const { data, semester, run } = useCtx()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState<{ k: SortKey; asc: boolean } | null>(null)

  const d = bySemester(data, semester)
  const editId = params.get('edit')
  const editing = params.get('new') ? 'new' : d.activities.find((a) => a.id === editId) ?? data.activities.find((a) => a.id === editId) ?? null
  const close = () => setParams({})

  const rows = d.activities
    .filter((a) => (!q || a.title.includes(q)) && (!cat || a.category === cat) && (!status || a.status === status))
    .map((a) => {
      const ps = d.payments.filter((p) => p.activity_id === a.id)
      const m = ps.map(calc)
      return { a, ps, net: m.reduce((s, x) => s + x.net, 0), tax: m.reduce((s, x) => s + x.tax, 0), files: d.evidence.filter((e) => e.activity_id === a.id).length }
    })
  if (sort) {
    const v = (r: (typeof rows)[number]) => (sort.k === 'net' ? r.net : sort.k === 'deadline' ? r.a.deadline ?? '9999' : r.a.title)
    rows.sort((x, y) => (v(x) < v(y) ? -1 : v(x) > v(y) ? 1 : 0) * (sort.asc ? 1 : -1))
  }
  const sortBtn = (k: SortKey, label: string) => (
    <button onClick={() => setSort(sort?.k === k ? { k, asc: !sort.asc } : { k, asc: true })} aria-label={`${label} 순으로 정렬`}>
      {label}{sort?.k === k ? (sort.asc ? ' ↑' : ' ↓') : ''}
    </button>
  )

  return (
    <>
      <div className="head">
        <div><h1>활동 목록</h1><p>{semester || '전체'} · {d.activities.length}건</p></div>
        <div className="bar"><SemesterSelect /><button className="btn" onClick={() => setParams({ new: '1' })}>+ 활동 추가</button></div>
      </div>

      <div className="bar">
        <label style={{ flex: '1 1 240px', maxWidth: 320 }}><span className="sr">활동명 검색</span><input className="f" type="search" placeholder="활동명 검색" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label><span className="sr">분류</span><select className="f" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">분류 전체</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <div className="seg" role="group" aria-label="상태">
          {['', ...STATUSES].map((s) => (
            <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>{s || '전체'} {s ? d.activities.filter((a) => a.status === s).length : d.activities.length}</button>
          ))}
        </div>
      </div>

      {data.activities.length === 0 ? (
        <div className="card stack" style={{ alignItems: 'start' }}>
          <h2>아직 활동이 없어요</h2>
          <p className="muted" style={{ margin: 0 }}>직접 추가하거나, 샘플 데이터를 한 번에 불러올 수 있어요.</p>
          <button className="btn ghost" onClick={() => run(async () => { const s = seed(); await saveMany('activities', s.activities); await saveMany('payments', s.payments) })}>메모 데이터 불러오기</button>
        </div>
      ) : (
        <div className="tablebox">
          <table className="t" style={{ minWidth: 900 }}>
            <thead><tr>
              <th scope="col" style={{ width: '32%' }}>{sortBtn('title', '활동명')}</th>
              <th scope="col" style={{ width: '13%' }}>분류</th>
              <th scope="col" style={{ width: '9%' }}>상태</th>
              <th scope="col" style={{ width: '12%' }}>결과</th>
              <th scope="col" style={{ width: '10%' }}>{sortBtn('deadline', '마감일')}</th>
              <th scope="col" className="r" style={{ width: '14%' }}>{sortBtn('net', '세후 금액')}</th>
              <th scope="col" className="r" style={{ width: '10%' }}>증빙</th>
            </tr></thead>
            <tbody>
              {rows.map(({ a, ps, net, tax, files }) => {
                const late = a.status === '준비' && a.deadline && dday(a.deadline) < 0
                const unpaid = ps.length > 0 && ps.every((p) => !p.paid_at)
                const mins = ps.reduce((s, p) => s + (p.kind === 'hourly' ? p.minutes : 0), 0)
                const sub = [mins && `${hours(mins)}시간`, tax && `세금 ${won(tax)}`, unpaid && '입금 전', ps.length > 1 && `입금 ${ps.length}건`].filter(Boolean).join(' · ')
                return (
                  <tr key={a.id}>
                    <th scope="row"><button className="link" style={{ color: 'var(--ink)', fontWeight: 500 }} onClick={() => setParams({ edit: a.id })}>{a.title}</button>{a.memo && <div className="sub">{a.memo}</div>}</th>
                    <td>{a.category}</td>
                    <td><span className={`chip c-${a.status}`}>{a.status}</span></td>
                    <td>{a.award_name ? <b>{a.award_name}</b> : a.result ?? (a.status === '제출' && a.category.endsWith('공모전') ? <span className="muted">결과 대기</span> : '—')}</td>
                    <td className="num" style={late ? { color: 'var(--warn)', fontWeight: 600 } : undefined}>{md(a.deadline)}{late && ' 지남'}</td>
                    <td className="r num">{ps.length ? <>{won(net)}{sub && <div className="sub">{sub}</div>}</> : <span className="muted">—</span>}</td>
                    <td className="r num">{files ? files : a.status === '완료' && ps.some((p) => p.paid_at) ? <span className="chip c-warn">없음</span> : <span className="muted">—</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ActivityForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          semester={semester}
          evidence={editing === 'new' ? [] : data.evidence.filter((e) => e.activity_id === editing.id)}
          onClose={close}
          onSave={(a) => run(() => save('activities', a)).then(close)}
          onDelete={(a) => {
            const n = data.payments.filter((p) => p.activity_id === a.id).length
            const f = data.evidence.filter((e) => e.activity_id === a.id).length
            if (confirm(`"${a.title}"을(를) 지울까요?\n입금 ${n}건과 증빙 파일 ${f}개도 함께 지워지고 되돌릴 수 없어요.`)) run(() => remove('activities', a.id)).then(close)
          }}
        />
      )}
    </>
  )
}

function ActivityForm({ initial, semester, evidence, onClose, onSave, onDelete }: {
  initial: Activity | null; semester: string; evidence: Evidence[]; onClose: () => void; onSave: (a: Activity) => void; onDelete: (a: Activity) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [a, setA] = useState<Activity>(initial ?? {
    id: crypto.randomUUID(), title: '', category: '교내 공모전', semester: semester || currentSemester(), status: '준비',
    result: null, award_name: null, deadline: null, announce_date: null, link: null, memo: null, is_public: false,
  })
  useEffect(() => { ref.current?.showModal() }, [])
  const set = <K extends keyof Activity>(k: K, v: Activity[K]) => setA((x) => ({ ...x, [k]: v }))
  const text = (k: 'award_name' | 'link' | 'memo' | 'deadline' | 'announce_date') => ({ value: a[k] ?? '', onChange: (e: { target: { value: string } }) => set(k, e.target.value.trim() ? e.target.value : null) })

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="af-title">
      <form method="dialog" onSubmit={(e) => { e.preventDefault(); onSave(a) }}>
        <h2 id="af-title" style={{ fontSize: 20 }}>{initial ? '활동 수정' : '활동 추가'}</h2>
        <label className="lbl">활동명<input className="f" required autoFocus value={a.title} onChange={(e) => set('title', e.target.value)} /></label>
        <div className="two">
          <label className="lbl">분류<select className="f" value={a.category} onChange={(e) => set('category', e.target.value as Activity['category'])}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="lbl">학기<input className="f" required pattern="\d{4}-[12]" title="예: 2026-2" value={a.semester} onChange={(e) => set('semester', e.target.value)} /></label>
        </div>
        <div className="lbl">상태
          <div className="seg" role="group" aria-label="상태">
            {STATUSES.map((s) => <button type="button" key={s} aria-pressed={a.status === s} onClick={() => set('status', s)}>{s}</button>)}
          </div>
        </div>
        <div className="two">
          <label className="lbl">결과<select className="f" value={a.result ?? ''} onChange={(e) => set('result', (e.target.value || null) as Activity['result'])}><option value="">없음 / 대기</option>{RESULTS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="lbl">수상명<input className="f" placeholder="예: 최우수상" {...text('award_name')} /></label>
          <label className="lbl">마감일<input className="f" type="date" {...text('deadline')} /></label>
          <label className="lbl">발표일<input className="f" type="date" {...text('announce_date')} /></label>
        </div>
        <label className="lbl">공고 링크<input className="f" type="url" placeholder="https://" {...text('link')} /></label>
        <label className="lbl">메모<textarea className="f" {...text('memo')} /></label>
        <div className="lbl">증빙 (상장 · 확인서 · 입금 내역)
          {initial
            ? <EvidenceBox a={initial} ev={evidence} missing={false} defaultKind={initial.result ? '상장' : '확인서'} />
            : <span className="muted" style={{ fontWeight: 400 }}>저장한 뒤 다시 열면 파일을 올릴 수 있어요.</span>}
        </div>
        <label className="check"><input type="checkbox" checked={a.is_public} onChange={(e) => set('is_public', e.target.checked)} />공개 포트폴리오에 표시 (수상·선정일 때만 나와요)</label>
        <div className="bar" style={{ justifyContent: 'space-between', marginTop: 8 }}>
          {initial ? <button type="button" className="btn danger" onClick={() => onDelete(a)}>삭제</button> : <span />}
          <div className="bar"><button type="button" className="btn ghost" onClick={onClose}>취소</button><button className="btn">저장</button></div>
        </div>
      </form>
    </dialog>
  )
}
