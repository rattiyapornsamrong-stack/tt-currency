// src/components/layout/AppLayout.tsx
'use client'
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import type { User } from '@/types'

interface NavItem {
  href: string
  icon: string
  label: string
  badge?: string
  adminOnly?: boolean
  managerOnly?: boolean
}

const NAV: NavItem[] = [
  { href: '/dashboard',   icon: '📊', label: 'Dashboard' },
  { href: '/transaction', icon: '💱', label: 'ทำรายการ', badge: 'ใหม่' },
  { href: '/rates',       icon: '📈', label: 'อัตราแลกเปลี่ยน' },
  { href: '/history',     icon: '📋', label: 'ประวัติรายการ' },
  { href: '/kyc',         icon: '🪪', label: 'KYC ตรวจสอบตัวตน' },
  { href: '/ocr',         icon: '🔍', label: 'OCR สแกนเอกสาร' },
  { href: '/receipt',     icon: '🧾', label: 'ออกใบเสร็จ' },
  { href: '/branches',    icon: '🏬', label: 'สาขา 26 แห่ง', managerOnly: true },
  { href: '/reports',     icon: '📑', label: 'รายงาน', managerOnly: true },
  { href: '/staff',       icon: '👥', label: 'พนักงาน', adminOnly: true },
  { href: '/compliance',  icon: '🛡️', label: 'Compliance ธปท.', managerOnly: true },
  { href: '/settings',    icon: '⚙️', label: 'ตั้งค่าระบบ', adminOnly: true },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [time, setTime] = useState('')
  const router   = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(d => setUser(d.user))
      .catch(() => router.push('/login'))
  }, [])

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('th-TH', { hour12: false }))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const canSee = (item: NavItem) => {
    if (!user) return false
    if (item.adminOnly   && user.role !== 'ADMIN') return false
    if (item.managerOnly && user.role === 'STAFF') return false
    return true
  }

  const roleColor = { ADMIN: '#C0392B', MANAGER: '#B8720A', STAFF: '#2D7A4F' }[user?.role || 'STAFF']
  const roleBg    = { ADMIN: '#FDECEA', MANAGER: '#FEF5E7', STAFF: '#EAF5EE' }[user?.role || 'STAFF']

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

      {/* ── SIDEBAR ──────────────────────────────────── */}
      <aside style={{
        width: 252, minWidth: 252, flexShrink: 0,
        background: 'linear-gradient(180deg,#1A1208 0%,#3D2E0E 100%)',
        display: 'flex', flexDirection: 'column',
        boxShadow: '4px 0 20px rgba(90,60,0,0.18)',
        zIndex: 10,
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 18px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(145deg,#C9A84C,#8A6F20)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Cormorant Garamond',serif", fontSize: 18, fontWeight: 700, color: '#fff',
            boxShadow: '0 3px 10px rgba(184,149,42,0.4)',
          }}>T</div>
          <div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 13.5, fontWeight: 700, color: '#E8C97A' }}>T.T. Currency</div>
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', letterSpacing: 2, textTransform: 'uppercase' }}>Enterprise v1.0</div>
          </div>
        </div>

        {/* Branch pill */}
        <div style={{ margin: '12px 14px 0', padding: '8px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 9 }}>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 3 }}>สาขาปัจจุบัน</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#7edba3' }}>🏬 {user?.branchCode} — {user?.branchName?.substring(0, 14) || '...'}</div>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '14px 10px', overflowY: 'auto' }}>
          <SbSection label="หลัก" />
          {NAV.slice(0, 7).filter(canSee).map(item => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}

          {(user?.role === 'MANAGER' || user?.role === 'ADMIN') && (
            <>
              <SbSection label="จัดการ" />
              {NAV.slice(7).filter(canSee).map(item => (
                <NavLink key={item.href} item={item} active={pathname === item.href} />
              ))}
            </>
          )}
        </nav>

        {/* User footer */}
        <div style={{ padding: '12px 14px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
            background: roleBg, color: roleColor,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 800,
            border: '2px solid rgba(184,149,42,0.4)',
          }}>{user?.nick?.[0] || '?'}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'rgba(255,255,255,0.88)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.nick || '...'}
            </div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)' }}>{user?.role}</div>
          </div>
          <button
            onClick={logout}
            title="ออกจากระบบ"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'rgba(255,255,255,0.4)', padding: 4, transition: 'color 0.18s' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#ff9b8f')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}
          >🚪</button>
        </div>
      </aside>

      {/* ── MAIN ─────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Topbar */}
        <header style={{
          height: 58, padding: '0 24px', flexShrink: 0,
          background: '#fff', borderBottom: '1px solid rgba(184,149,42,0.18)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(90,60,0,0.08)',
        }}>
          <div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 18, fontWeight: 700, color: '#1A1208' }}>
              {NAV.find(n => n.href === pathname)?.label || 'Dashboard'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#8A6F20', background: '#F5E9C6', padding: '5px 11px', borderRadius: 7, border: '1px solid rgba(184,149,42,0.35)' }}>
              {time}
            </div>
            <button
              onClick={logout}
              style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '5px 12px', border: '1.5px solid rgba(184,149,42,0.35)',
                borderRadius: 8, background: '#FAF7F0', cursor: 'pointer',
                fontSize: 12, fontWeight: 600, color: '#7A6840',
                fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#C0392B'; (e.currentTarget as HTMLElement).style.background = '#FDECEA'; (e.currentTarget as HTMLElement).style.color = '#C0392B' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(184,149,42,0.35)'; (e.currentTarget as HTMLElement).style.background = '#FAF7F0'; (e.currentTarget as HTMLElement).style.color = '#7A6840' }}
            >
              <span style={{ fontSize: 14 }}>🚪</span> ออกจากระบบ
            </button>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: '22px 26px', background: '#FAF7F0' }}>
          {children}
        </main>

        {/* Footer */}
        <footer style={{ height: 36, padding: '0 24px', background: '#fff', borderTop: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10, color: '#A89970', flexShrink: 0 }}>
          <div><span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#2D7A4F', marginRight: 5, animation: 'pulse 2.5s infinite' }} />ระบบออนไลน์ · PostgreSQL Connected</div>
          <div>© 2569 T.T. Currency Exchange Co., Ltd.</div>
        </footer>
      </div>
    </div>
  )
}

function SbSection({ label }: { label: string }) {
  return <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.25)', padding: '0 8px', marginTop: 18, marginBottom: 4 }}>{label}</div>
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const router = useRouter()
  return (
    <div
      onClick={() => router.push(item.href)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
        marginBottom: 1, transition: 'all 0.16s', userSelect: 'none',
        background: active ? 'rgba(184,149,42,0.18)' : 'transparent',
        color: active ? '#E8C97A' : 'rgba(255,255,255,0.5)',
        borderLeft: active ? '2.5px solid #C9A84C' : '2.5px solid transparent',
        fontSize: 13, fontWeight: 500,
      }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)' }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = active ? '#E8C97A' : 'rgba(255,255,255,0.5)' }}
    >
      <span style={{ width: 16, textAlign: 'center', flexShrink: 0, fontSize: 13 }}>{item.icon}</span>
      <span style={{ flex: 1 }}>{item.label}</span>
      {item.badge && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 99, background: '#2D7A4F', color: '#fff' }}>{item.badge}</span>}
    </div>
  )
}
