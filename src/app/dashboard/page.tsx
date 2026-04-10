// src/app/dashboard/page.tsx
'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppLayout from '@/components/layout/AppLayout'
import type { DashboardStats, Transaction } from '@/types'

export default function DashboardPage() {
  const [stats, setStats]   = useState<DashboardStats | null>(null)
  const [recent, setRecent] = useState<Transaction[]>([])
  const [rates, setRates]   = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard').then(r => r.json()),
      fetch('/api/rates').then(r => r.json()),
    ]).then(([dash, ratesData]) => {
      if (dash.stats) { setStats(dash.stats); setRecent(dash.recentTx || []) }
      if (ratesData.rates) setRates(ratesData.rates.filter((r: any) => !r.tier).slice(0, 8))
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const fmt  = (n: number) => '฿' + n.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  const fmtR = (n: number, d = 2) => n.toFixed(d)

  return (
    <AppLayout>
      <div style={{ animation: 'fadeUp 0.25s ease' }}>
        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
          <StatCard label="ยอดรวมวันนี้"    value={stats ? fmt(stats.total) : '...'} sub={`BUY ${fmt(stats?.buySum||0)} · SELL ${fmt(stats?.sellSum||0)}`} accent="#B8952A" icon="💰" />
          <StatCard label="รายการวันนี้"    value={stats?.txToday ?? '...'} sub="รายการทั้งหมด" accent="#0fb8a0" icon="📋" />
          <StatCard label="สาขาออนไลน์"    value={stats ? `${stats.branchOnline}/${stats.branchCount}` : '...'} sub="จาก 26 สาขา" accent="#2D7A4F" icon="🏬" />
          <StatCard label="KYC รอดำเนินการ" value={stats?.kycPending ?? '...'} sub="เกิน ฿450,000" accent="#C0392B" icon="🛡️" alert={!!(stats?.kycPending && stats.kycPending > 0)} />
        </div>

        {/* KYC warning */}
        {stats?.kycPending && stats.kycPending > 0 ? (
          <div style={{ background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 11, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, cursor: 'pointer' }} onClick={() => router.push('/kyc')}>
            <span style={{ fontSize: 18 }}>⚠️</span>
            <div><div style={{ fontSize: 12.5, fontWeight: 700, color: '#C0392B' }}>มี {stats.kycPending} รายการรอ KYC</div>
              <div style={{ fontSize: 11, color: '#7A6840', marginTop: 2 }}>กดเพื่อดำเนินการ · ตาม ธปท. ประกาศ 16/2566</div></div>
          </div>
        ) : null}

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 20 }}>
          {[
            { icon: '💱', label: 'ทำรายการ',     sub: 'BUY / SELL',    href: '/transaction' },
            { icon: '🔍', label: 'OCR สแกน',     sub: 'เอกสาร',         href: '/ocr' },
            { icon: '🧾', label: 'ใบเสร็จ',       sub: 'ออก / พิมพ์',    href: '/receipt' },
            { icon: '📈', label: 'อัตราแลก',      sub: 'ดู / แก้ไข',     href: '/rates' },
            { icon: '📑', label: 'รายงาน',        sub: 'Export Excel',   href: '/reports' },
          ].map(q => (
            <button key={q.href} onClick={() => router.push(q.href)} style={qBtnStyle}
              onMouseEnter={e => { Object.assign((e.currentTarget as HTMLElement).style, { borderColor: '#C9A84C', background: '#F5E9C6', transform: 'translateY(-2px)', boxShadow: '0 6px 24px rgba(90,60,0,0.12)' }) }}
              onMouseLeave={e => { Object.assign((e.currentTarget as HTMLElement).style, { borderColor: 'rgba(184,149,42,0.18)', background: '#fff', transform: 'translateY(0)', boxShadow: '0 2px 8px rgba(90,60,0,0.08)' }) }}
            >
              <div style={{ fontSize: 22 }}>{q.icon}</div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1A1208' }}>{q.label}</div>
              <div style={{ fontSize: 9.5, color: '#A89970' }}>{q.sub}</div>
            </button>
          ))}
        </div>

        {/* Main content grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 310px', gap: 16 }}>
          {/* Recent transactions */}
          <div style={cardStyle}>
            <div style={cardHdStyle}>
              <div><div style={cardTitleStyle}>รายการล่าสุด</div><div style={cardSubStyle}>Real-time · ทุกสาขา</div></div>
              <div style={{ display: 'flex', gap: 7 }}>
                <button onClick={() => router.push('/history')} style={btnOutlineStyle}>ดูทั้งหมด</button>
                <button onClick={() => router.push('/transaction')} style={btnGoldStyle}>+ รายการใหม่</button>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              {loading ? <LoadingRow /> : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead><tr>{['ID','สกุล','ประเภท','จำนวน','อัตรา','THB','สาขา','สถานะ'].map(h => (
                    <th key={h} style={{ padding: '9px 12px', textAlign: 'left', fontSize: 9.5, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#A89970', background: '#FAF7F0', borderBottom: '1.5px solid rgba(184,149,42,0.18)', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}</tr></thead>
                  <tbody>
                    {recent.map(tx => (
                      <tr key={tx.id} style={{ borderBottom: '1px solid rgba(184,149,42,0.08)' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FAF7F0'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                        <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 10.5, color: '#A89970' }}>{tx.refNo}</td>
                        <td style={{ padding: '9px 12px' }}><span style={{ fontSize: 15 }}>{tx.currency.flag}</span> <strong style={{ fontSize: 12 }}>{tx.currency.code}</strong></td>
                        <td style={{ padding: '9px 12px' }}><span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: tx.type === 'BUY' ? '#EAF5EE' : '#FDECEA', color: tx.type === 'BUY' ? '#2D7A4F' : '#C0392B', border: `1px solid ${tx.type === 'BUY' ? '#B8DEC8' : '#F0B8B3'}` }}>{tx.type}</span></td>
                        <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 12, color: tx.type === 'BUY' ? '#2D7A4F' : '#C0392B', fontWeight: 600 }}>{tx.foreignAmount.toLocaleString()}</td>
                        <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 11, color: '#7A6840' }}>{fmtR(tx.rate, tx.rate < 1 ? 4 : 2)}</td>
                        <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontWeight: 700, fontSize: 12 }}>{fmt(tx.thbAmount)}</td>
                        <td style={{ padding: '9px 12px', fontSize: 11, color: '#7A6840' }}>{tx.branch.code}</td>
                        <td style={{ padding: '9px 12px' }}>
                          {tx.kycRequired && <span style={{ marginRight: 4, padding: '2px 7px', borderRadius: 99, fontSize: 9, fontWeight: 700, background: '#FDECEA', color: '#C0392B', border: '1px solid #F0B8B3' }}>⚠KYC</span>}
                          <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: '#ebfaf8', color: '#0d9080', border: '1px solid #a8e8e0' }}>เสร็จสิ้น</span>
                        </td>
                      </tr>
                    ))}
                    {!loading && recent.length === 0 && (
                      <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: '#A89970', fontSize: 13 }}>ยังไม่มีรายการวันนี้</td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Rates */}
            <div style={cardStyle}>
              <div style={cardHdStyle}>
                <div style={cardTitleStyle}>อัตราแลกเปลี่ยน</div>
                <div style={{ display: 'flex', gap: 12, fontSize: 9.5, fontWeight: 700 }}>
                  <span style={{ color: '#2D7A4F' }}>BUY</span><span style={{ color: '#C0392B' }}>SELL</span>
                </div>
              </div>
              {loading ? <LoadingRow /> : rates.map(r => (
                <div key={r.code} style={{ display: 'flex', alignItems: 'center', padding: '8px 14px', borderBottom: '1px solid rgba(184,149,42,0.07)', gap: 8 }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FAF7F0'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                  <span style={{ fontSize: 17, minWidth: 22, textAlign: 'center' }}>{r.flag}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1A1208' }}>{r.code}</div>
                    <div style={{ fontSize: 9.5, color: '#A89970' }}>{r.name.substring(0, 16)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#2D7A4F', fontWeight: 600 }}>{fmtR(r.buyRate, r.buyRate < 1 ? 4 : 2)}</span>
                    <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#C0392B', fontWeight: 600 }}>{fmtR(r.sellRate, r.sellRate < 1 ? 4 : 2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function StatCard({ label, value, sub, accent, icon, alert }: any) {
  return (
    <div style={{ ...cardStyle, padding: 18, position: 'relative', overflow: 'hidden', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' }}
      onMouseEnter={e => Object.assign((e.currentTarget as HTMLElement).style, { transform: 'translateY(-2px)', boxShadow: '0 6px 24px rgba(90,60,0,0.12)' })}
      onMouseLeave={e => Object.assign((e.currentTarget as HTMLElement).style, { transform: 'translateY(0)', boxShadow: '0 2px 8px rgba(90,60,0,0.08)' })}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${accent},${accent}88)` }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 9, background: `${accent}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{icon}</div>
        {alert && <span style={{ fontSize: 9.5, fontWeight: 700, padding: '2px 7px', borderRadius: 99, background: '#FDECEA', color: '#C0392B', border: '1px solid #F0B8B3' }}>⚠ ด่วน</span>}
      </div>
      <div style={{ fontSize: 23, fontWeight: 800, fontFamily: 'monospace', color: '#1A1208', lineHeight: 1, marginBottom: 3 }}>{value}</div>
      <div style={{ fontSize: 12, color: '#7A6840', fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: 10, color: '#A89970', marginTop: 8, paddingTop: 7, borderTop: '1px solid rgba(184,149,42,0.18)' }}>{sub}</div>
    </div>
  )
}

function LoadingRow() {
  return (
    <div style={{ padding: 32, textAlign: 'center', color: '#A89970' }}>
      <div style={{ width: 28, height: 28, border: '3px solid #F5E9C6', borderTopColor: '#C9A84C', borderRadius: '50%', animation: 'spin 0.9s linear infinite', margin: '0 auto 8px' }} />
      กำลังโหลด...
    </div>
  )
}

const cardStyle: React.CSSProperties = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const cardHdStyle: React.CSSProperties = { padding: '14px 18px 12px', borderBottom: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,#fff,#FAF7F0)' }
const cardTitleStyle: React.CSSProperties = { fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 700, color: '#1A1208' }
const cardSubStyle: React.CSSProperties = { fontSize: 11, color: '#A89970', marginTop: 2 }
const qBtnStyle: React.CSSProperties = { background: '#fff', border: '1.5px solid rgba(184,149,42,0.18)', borderRadius: 13, padding: '13px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, cursor: 'pointer', textAlign: 'center', boxShadow: '0 2px 8px rgba(90,60,0,0.08)', transition: 'all 0.18s', fontFamily: "'Sarabun',sans-serif" }
const btnGoldStyle: React.CSSProperties = { padding: '5px 13px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', background: 'linear-gradient(135deg,#C9A84C,#8A6F20)', color: '#fff', fontFamily: "'Sarabun',sans-serif", boxShadow: '0 2px 8px rgba(184,149,42,0.3)', transition: 'all 0.18s' }
const btnOutlineStyle: React.CSSProperties = { padding: '5px 13px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1.5px solid rgba(184,149,42,0.35)', background: '#FAF7F0', color: '#7A6840', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
