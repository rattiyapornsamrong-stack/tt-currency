// src/app/login/page.tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

const DEMO_USERS = [
  { nick: 'ADMIN', role: 'Admin', branch: 'B1', pw: 'admin1234', color: '#FDECEA', text: '#C0392B' },
  { nick: 'TU',    role: 'Manager', branch: 'B1', pw: 'tu', color: '#FEF5E7', text: '#B8720A' },
  { nick: 'JANE',  role: 'Staff', branch: 'B1', pw: 'jane', color: '#EAF5EE', text: '#2D7A4F' },
]

export default function LoginPage() {
  const [nick, setNick] = useState('')
  const [pw, setPw]     = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr]   = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    // Redirect if already logged in
    fetch('/api/auth/me').then(r => { if (r.ok) router.push('/dashboard') })
  }, [])

  const doLogin = async () => {
    if (!nick || !pw) { setErr('กรุณากรอกชื่อเล่นและรหัสผ่าน'); return }
    setLoading(true); setErr('')
    try {
      const res  = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick: nick.toUpperCase(), password: pw }),
      })
      const data = await res.json()
      if (!res.ok) { setErr(data.error || 'เข้าสู่ระบบล้มเหลว'); return }
      router.push('/dashboard')
    } catch {
      setErr('ไม่สามารถเชื่อมต่อได้ กรุณาลองใหม่')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(145deg,#FAF7F0 0%,#F4EFE4 40%,#EDE6D6 100%)',
      padding: '24px',
    }}>
      {/* Background decoration */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 50% at 15% 15%, rgba(184,149,42,0.12) 0%, transparent 60%), radial-gradient(ellipse 50% 50% at 85% 85%, rgba(184,149,42,0.07) 0%, transparent 55%)',
      }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', animation: 'fadeUp 0.5s cubic-bezier(0.16,1,0.3,1)' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 64, height: 64, margin: '0 auto 14px',
            background: 'linear-gradient(145deg,#C9A84C,#8A6F20)',
            borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Cormorant Garamond',serif", fontSize: 30, fontWeight: 700, color: '#fff',
            boxShadow: '0 8px 30px rgba(184,149,42,0.4)',
          }}>T</div>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 700, color: '#1A1208' }}>
            T.T. Currency Exchange
          </div>
          <div style={{ fontSize: 10, color: '#A89970', letterSpacing: '2.5px', textTransform: 'uppercase', marginTop: 4 }}>
            Enterprise Management System
          </div>
        </div>

        {/* Card */}
        <div style={{
          background: '#fff', border: '1px solid rgba(184,149,42,0.35)',
          borderRadius: 20, padding: 32,
          boxShadow: '0 16px 56px rgba(90,60,0,0.18)',
        }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>เข้าสู่ระบบ</div>
          <div style={{ fontSize: 12, color: '#7A6840', marginBottom: 24 }}>
            กรอก Employee ID และรหัสผ่านของท่าน
          </div>

          {/* Error */}
          {err && (
            <div style={{
              background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 9,
              padding: '9px 13px', fontSize: 12, color: '#C0392B', marginBottom: 14, animation: 'fadeIn 0.2s',
            }}>❌ {err}</div>
          )}

          {/* Nick field */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#7A6840', letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: 5 }}>
              Employee ID (ชื่อเล่น)
            </label>
            <input
              value={nick}
              onChange={e => setNick(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && doLogin()}
              placeholder="เช่น TU, BELL, ADMIN"
              autoComplete="username"
              style={inputStyle}
            />
          </div>

          {/* Password field */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#7A6840', letterSpacing: '0.6px', textTransform: 'uppercase', marginBottom: 5 }}>
              รหัสผ่าน
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={show ? 'text' : 'password'}
                value={pw}
                onChange={e => setPw(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && doLogin()}
                placeholder="รหัสผ่าน"
                autoComplete="current-password"
                style={{ ...inputStyle, paddingRight: 42 }}
              />
              <button
                onClick={() => setShow(!show)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#A89970' }}
              >{show ? '🙈' : '👁️'}</button>
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={doLogin}
            disabled={loading}
            style={{
              width: '100%', padding: 13, borderRadius: 11,
              background: loading ? '#ccc' : 'linear-gradient(135deg,#C9A84C,#8A6F20)',
              color: '#fff', fontSize: 14, fontWeight: 700,
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: "'Sarabun',sans-serif",
              boxShadow: loading ? 'none' : '0 4px 14px rgba(184,149,42,0.35)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? '⏳ กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ →'}
          </button>

          {/* Demo accounts */}
          <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid rgba(184,149,42,0.18)' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#A89970', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 10 }}>
              บัญชีทดสอบ
            </div>
            {DEMO_USERS.map(u => (
              <button
                key={u.nick}
                onClick={() => { setNick(u.nick); setPw(u.pw); setErr('') }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: 9,
                  padding: '7px 11px', borderRadius: 9,
                  border: '1.5px solid rgba(184,149,42,0.18)',
                  background: '#FAF7F0', cursor: 'pointer',
                  marginBottom: 6, transition: 'all 0.15s', textAlign: 'left',
                  fontFamily: "'Sarabun',sans-serif",
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#C9A84C'; (e.currentTarget as HTMLElement).style.background = '#F5E9C6' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(184,149,42,0.18)'; (e.currentTarget as HTMLElement).style.background = '#FAF7F0' }}
              >
                <div style={{
                  width: 27, height: 27, borderRadius: '50%', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  background: u.color, color: u.text, fontSize: 11, fontWeight: 800, flexShrink: 0,
                }}>{u.nick[0]}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1A1208' }}>{u.nick}</div>
                  <div style={{ fontSize: 10, color: '#7A6840' }}>
                    {u.role} · รหัส: <span style={{ fontFamily: 'monospace', color: u.text }}>{u.pw}</span>
                  </div>
                </div>
                <div style={{ fontSize: 10, color: '#1A5C8C' }}>{u.branch}</div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 10.5, color: '#A89970' }}>
          🔒 ระบบปลอดภัย · ธนาคารแห่งประเทศไทย Compliant · v1.0
        </div>
      </div>
    </main>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 13px',
  background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)',
  borderRadius: 9, fontSize: 14, color: '#1A1208',
  fontFamily: "'Sarabun',sans-serif", outline: 'none',
  transition: 'all 0.2s',
}
