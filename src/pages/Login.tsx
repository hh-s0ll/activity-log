import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { demo, signIn } from '../api.ts'
import { errText } from '../util.ts'

export function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (demo) return <Navigate to="/admin" replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await signIn(email, password)
      nav('/admin', { replace: true })
    } catch (x) {
      const m = errText(x)
      setErr(/invalid login credentials/i.test(m) ? '이메일이나 비밀번호가 맞지 않아요.' : m)
      setBusy(false)
    }
  }

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 16 }}>
      <form className="card stack" style={{ width: 'min(400px, 100%)', '--gap': '16px' } as React.CSSProperties} onSubmit={submit}>
        <h1 style={{ fontSize: 24 }}>관리 페이지 로그인</h1>
        <label className="lbl">이메일<input className="f" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="lbl">비밀번호<input className="f" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? '로그인 중…' : '로그인'}</button>
      </form>
    </main>
  )
}
