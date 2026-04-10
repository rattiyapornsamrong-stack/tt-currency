// src/app/history/page.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import type { Transaction } from '@/types'

export default function HistoryPage() {
  const [txs, setTxs]         = useState<Transaction[]>([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ type: '', branch: '', currency: '', from: '', to: '' })

  const load = useCallback(async (p = 1) => {
    setLoading(true)
    const q = new URLSearchParams({ page: String(p), limit: '15', ...Object.fromEntries(Object.entries(filters).filter(([,v]) => v)) })
    const res = await fetch('/api/transactions?' + q).then(r => r.json()).catch(() => ({}))
    setTxs(res.transactions || [])
    setTotal(res.total || 0)
    setPage(p)
    setLoading(false)
  }, [filters])

  useEffect(() => { load(1) }, [load])

  const exportExcel = () => {
    const q = new URLSearchParams({ format: 'excel', from: filters.from || new Date().toISOString().slice(0,10), to: filters.to || new Date().toISOString().slice(0,10) })
    window.open('/api/reports?' + q, '_blank')
  }

  const fmt = (n: number) => '฿' + n.toLocaleString('th-TH', { maximumFractionDigits: 0 })
  const pages = Math.ceil(total / 15)

  return (
    <AppLayout>
      <div style={{ animation: 'fadeUp 0.25s ease' }}>
        <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>📋 ประวัติรายการ</div>
        <div style={{ fontSize: 13, color: '#7A6840', marginBottom: 20 }}>บันทึกธุรกรรมทุกสาขา · Real-time from PostgreSQL</div>

        <div style={cardStyle}>
          <div style={cardHdStyle}>
            <div><div style={cardTitleStyle}>รายการทั้งหมด</div><div style={{ fontSize: 11, color: '#A89970', marginTop: 2 }}>รวม {total.toLocaleString()} รายการ</div></div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={exportExcel} style={btnGreenStyle}>📥 Export Excel</button>
              <button onClick={() => load(1)} style={btnOutlineStyle}>🔄 รีเฟรช</button>
            </div>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: 9, padding: '11px 16px', borderBottom: '1px solid rgba(184,149,42,0.18)', background: '#FAF7F0', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 150 }}>
              <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#A89970', fontSize: 13 }}>🔍</span>
              <input placeholder="ค้นหา..." style={{ ...filterInput, paddingLeft: 28 }} />
            </div>
            {[
              { label: 'ประเภท', key: 'type', opts: [['','ทุกประเภท'],['BUY','BUY'],['SELL','SELL']] },
            ].map(f => (
              <select key={f.key} value={(filters as any)[f.key]} onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.value }))} style={filterSelect}>
                {f.opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ))}
            <input type="date" value={filters.from} onChange={e => setFilters(p => ({ ...p, from: e.target.value }))} style={{ ...filterInput, width: 140 }} />
            <span style={{ color: '#A89970', fontSize: 12, alignSelf: 'center' }}>ถึง</span>
            <input type="date" value={filters.to} onChange={e => setFilters(p => ({ ...p, to: e.target.value }))} style={{ ...filterInput, width: 140 }} />
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>{['เลขที่','วัน/เวลา','สกุล','ประเภท','จำนวน','อัตรา','THB','ลูกค้า','Remark','สาขา','พนักงาน','KYC','สถานะ'].map(h => (
                  <th key={h} style={{ padding: '9px 12px', textAlign: 'left', fontSize: 9.5, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#A89970', background: '#FAF7F0', borderBottom: '1.5px solid rgba(184,149,42,0.18)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={13} style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ width: 28, height: 28, border: '3px solid #F5E9C6', borderTopColor: '#C9A84C', borderRadius: '50%', animation: 'spin 0.9s linear infinite', margin: '0 auto 8px' }} />
                    <div style={{ fontSize: 13, color: '#A89970' }}>กำลังโหลด...</div>
                  </td></tr>
                )}
                {!loading && txs.length === 0 && (
                  <tr><td colSpan={13} style={{ padding: 40, textAlign: 'center', color: '#A89970', fontSize: 13 }}>ไม่พบรายการ</td></tr>
                )}
                {!loading && txs.map(tx => {
                  const dec = tx.rate < 1 ? 4 : 2
                  return (
                    <tr key={tx.id} style={{ borderBottom: '1px solid rgba(184,149,42,0.07)' }}
                      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FAF7F0'}
                      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                      <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 10.5, color: '#A89970', whiteSpace: 'nowrap' }}>{tx.refNo}</td>
                      <td style={{ padding: '9px 12px', fontSize: 11, color: '#7A6840', whiteSpace: 'nowrap' }}>{new Date(tx.createdAt).toLocaleDateString('th-TH',{day:'2-digit',month:'2-digit',year:'2-digit'})} {new Date(tx.createdAt).toLocaleTimeString('th-TH',{hour12:false,hour:'2-digit',minute:'2-digit'})}</td>
                      <td style={{ padding: '9px 12px' }}><span style={{ fontSize: 14 }}>{tx.currency.flag}</span> <strong style={{ fontSize: 12 }}>{tx.currency.code}</strong></td>
                      <td style={{ padding: '9px 12px' }}><span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: tx.type === 'BUY' ? '#EAF5EE' : '#FDECEA', color: tx.type === 'BUY' ? '#2D7A4F' : '#C0392B', border: `1px solid ${tx.type === 'BUY' ? '#B8DEC8' : '#F0B8B3'}` }}>{tx.type}</span></td>
                      <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 12, color: tx.type === 'BUY' ? '#2D7A4F' : '#C0392B', fontWeight: 600 }}>{tx.foreignAmount.toLocaleString()}</td>
                      <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontSize: 11, color: '#7A6840' }}>{tx.rate.toFixed(dec)}</td>
                      <td style={{ padding: '9px 12px', fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>{fmt(tx.thbAmount)}</td>
                      <td style={{ padding: '9px 12px', fontSize: 11.5, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tx.customerName || '—'}</td>
                      <td style={{ padding: '9px 12px' }}><span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 9.5, fontWeight: 700, background: '#EBF3FA', color: '#1A5C8C', border: '1px solid #A8C8E8' }}>{tx.remark}</span></td>
                      <td style={{ padding: '9px 12px', fontSize: 11, color: '#7A6840' }}>{tx.branch.code}</td>
                      <td style={{ padding: '9px 12px', fontSize: 11, color: '#7A6840' }}>{tx.staff.nick}</td>
                      <td style={{ padding: '9px 12px' }}>{tx.kycRequired ? <span style={{ padding: '2px 7px', borderRadius: 99, fontSize: 9.5, fontWeight: 700, background: '#FDECEA', color: '#C0392B', border: '1px solid #F0B8B3' }}>⚠ KYC</span> : <span style={{ fontSize: 11, color: '#A89970' }}>—</span>}</td>
                      <td style={{ padding: '9px 12px' }}><span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: '#ebfaf8', color: '#0d9080', border: '1px solid #a8e8e0' }}>เสร็จ</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(184,149,42,0.18)', background: '#FAF7F0' }}>
              <span style={{ fontSize: 11.5, color: '#7A6840' }}>หน้า {page} / {pages} · รวม {total.toLocaleString()} รายการ</span>
              <div style={{ display: 'flex', gap: 5 }}>
                <button onClick={() => load(page - 1)} disabled={page <= 1} style={{ ...paginBtn, opacity: page <= 1 ? 0.4 : 1 }}>◀</button>
                {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                  const p = Math.max(1, page - 2) + i
                  if (p > pages) return null
                  return <button key={p} onClick={() => load(p)} style={{ ...paginBtn, background: p === page ? 'linear-gradient(135deg,#C9A84C,#8A6F20)' : '#fff', color: p === page ? '#fff' : '#7A6840', fontWeight: p === page ? 700 : 500 }}>{p}</button>
                })}
                <button onClick={() => load(page + 1)} disabled={page >= pages} style={{ ...paginBtn, opacity: page >= pages ? 0.4 : 1 }}>▶</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

const cardStyle: React.CSSProperties     = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const cardHdStyle: React.CSSProperties   = { padding: '14px 18px 12px', borderBottom: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,#fff,#FAF7F0)' }
const cardTitleStyle: React.CSSProperties = { fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 700, color: '#1A1208' }
const btn: React.CSSProperties           = { display: 'flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
const btnGreenStyle: React.CSSProperties  = { ...btn, background: '#EAF5EE', border: '1px solid #B8DEC8', color: '#2D7A4F' }
const btnOutlineStyle: React.CSSProperties = { ...btn, background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', color: '#7A6840' }
const filterInput: React.CSSProperties   = { padding: '6px 10px', background: '#fff', border: '1.5px solid rgba(184,149,42,0.35)', borderRadius: 8, fontSize: 12, color: '#1A1208', fontFamily: "'Sarabun',sans-serif", outline: 'none' }
const filterSelect: React.CSSProperties  = { ...filterInput, cursor: 'pointer' }
const paginBtn: React.CSSProperties      = { width: 30, height: 30, borderRadius: 7, border: '1.5px solid rgba(184,149,42,0.35)', background: '#fff', color: '#7A6840', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
