// src/app/rates/page.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import type { Currency } from '@/types'

export default function RatesPage() {
  const [rates, setRates]       = useState<Currency[]>([])
  const [user, setUser]         = useState<any>(null)
  const [edits, setEdits]       = useState<Record<string, { buy: string; sell: string }>>({})
  const [dirty, setDirty]       = useState<Set<string>>(new Set())
  const [saving, setSaving]     = useState(false)
  const [filter, setFilter]     = useState('')
  const [group, setGroup]       = useState('')
  const [savedAt, setSavedAt]   = useState<string | null>(null)

  const load = useCallback(() => {
    fetch('/api/rates').then(r => r.json()).then(d => {
      if (d.rates) { setRates(d.rates); setEdits({}); setDirty(new Set()) }
    })
  }, [])

  useEffect(() => {
    load()
    fetch('/api/auth/me').then(r => r.json()).then(d => setUser(d.user))
  }, [load])

  const canEdit = user?.role === 'ADMIN' || user?.role === 'MANAGER'

  const onChange = (code: string, field: 'buy' | 'sell', val: string) => {
    setEdits(p => ({ ...p, [code]: { buy: p[code]?.buy ?? '', sell: p[code]?.sell ?? '', [field]: val } }))
    setDirty(p => new Set([...p, code]))
  }

  const saveAll = async () => {
    if (!dirty.size) return
    setSaving(true)
    const updates = [...dirty].map(code => {
      const r = rates.find(c => c.code === code)!
      const e = edits[code]
      return { code, buyRate: parseFloat(e?.buy || '') || r.buyRate, sellRate: parseFloat(e?.sell || '') || r.sellRate }
    })
    const res = await fetch('/api/rates', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates }),
    })
    if (res.ok) { setSavedAt(new Date().toLocaleTimeString('th-TH', { hour12: false })); load() }
    setSaving(false)
  }

  const filtered = rates.filter(c => {
    if (!c.tier && filter) return c.code.toLowerCase().includes(filter.toLowerCase()) || c.name.includes(filter)
    if (group && c.group !== group) return false
    return true
  })

  const dec = (v: number) => v < 0.001 ? 5 : v < 0.01 ? 4 : v < 1 ? 3 : 2

  return (
    <AppLayout>
      <div style={{ animation: 'fadeUp 0.25s ease' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>📈 อัตราแลกเปลี่ยน</div>
            <div style={{ fontSize: 13, color: '#7A6840' }}>
              {canEdit ? 'แก้ไขและบันทึกอัตรา Real-time ทุกสาขา' : 'อัตราซื้อ-ขายปัจจุบัน'}
              {savedAt && <span style={{ marginLeft: 10, color: '#2D7A4F', fontSize: 12, fontWeight: 600 }}>✓ อัปเดต {savedAt} น.</span>}
            </div>
          </div>
          {canEdit && dirty.size > 0 && (
            <div style={{ display: 'flex', gap: 9 }}>
              <button onClick={load} style={btnOutlineStyle}>↺ รีเซ็ต</button>
              <button onClick={saveAll} disabled={saving} style={{ ...btnGoldStyle, opacity: saving ? 0.7 : 1 }}>
                {saving ? '⏳ กำลังบันทึก...' : `💾 บันทึก ${dirty.size} สกุล`}
              </button>
            </div>
          )}
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 18 }}>
          {[
            { label: 'สกุลเงิน', val: rates.filter(c=>!c.tier).length, icon: '💱', color: '#B8952A' },
            { label: 'กำลังแก้ไข', val: dirty.size, icon: '✏️', color: '#B8720A' },
            { label: 'อัปเดตล่าสุด', val: savedAt || '—', icon: '🕐', color: '#1A5C8C' },
            { label: 'สาขาซิงค์', val: '26/26', icon: '🏬', color: '#2D7A4F' },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, padding: 16, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: s.color }} />
              <div style={{ fontSize: 20, marginBottom: 6 }}>{s.icon}</div>
              <div style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 800, color: '#1A1208' }}>{s.val}</div>
              <div style={{ fontSize: 12, color: '#7A6840' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={cardStyle}>
          {/* Filters */}
          <div style={{ display: 'flex', gap: 9, padding: '11px 16px', borderBottom: '1px solid rgba(184,149,42,0.18)', background: '#FAF7F0', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 150 }}>
              <span style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#A89970', fontSize: 13 }}>🔍</span>
              <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="ค้นหาสกุลเงิน..." style={{ ...filterInput, paddingLeft: 28, width: '100%' }} />
            </div>
            {[['','ทุกกลุ่ม'],['major','Major'],['asia','Asia'],['mid','Middle East'],['other','Other']].map(([v,l]) => (
              <button key={v} onClick={() => setGroup(v)} style={{ padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1.5px solid ${group===v ? '#C9A84C' : 'rgba(184,149,42,0.35)'}`, background: group===v ? '#F5E9C6' : '#fff', color: group===v ? '#8A6F20' : '#7A6840', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }}>{l}</button>
            ))}
            {canEdit && dirty.size > 0 && (
              <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700, background: '#FEF5E7', color: '#B8720A', border: '1px solid #F5D08A' }}>แก้ไข {dirty.size} สกุล</span>
            )}
          </div>

          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '180px 80px 1fr 110px 110px 80px 60px', gap: 8, padding: '8px 16px', borderBottom: '1px solid rgba(184,149,42,0.18)', fontSize: 9.5, fontWeight: 700, letterSpacing: '1.2px', textTransform: 'uppercase', color: '#A89970', background: '#FAF7F0' }}>
            <span>สกุลเงิน</span><span style={{textAlign:'center'}}>BoT Ref</span><span></span>
            <span style={{textAlign:'center',color:'#2D7A4F'}}>BUY</span>
            <span style={{textAlign:'center',color:'#C0392B'}}>SELL</span>
            <span style={{textAlign:'center'}}>Spread</span>
            <span style={{textAlign:'center'}}>สถานะ</span>
          </div>

          {/* Rows */}
          <div style={{ maxHeight: 520, overflowY: 'auto' }}>
            {filtered.map(r => {
              const d = dec(r.buyRate)
              const isDirty = dirty.has(r.code)
              const buyVal  = edits[r.code]?.buy ?? r.buyRate.toFixed(d)
              const sellVal = edits[r.code]?.sell ?? r.sellRate.toFixed(d)
              const spread  = (parseFloat(sellVal) - parseFloat(buyVal)).toFixed(d)
              const spColor = parseFloat(spread) > 0 && parseFloat(spread) / parseFloat(buyVal) > 0.03 ? '#C0392B' : '#B8952A'

              return (
                <div key={r.code} style={{ display: 'grid', gridTemplateColumns: '180px 80px 1fr 110px 110px 80px 60px', gap: 8, alignItems: 'center', padding: '9px 16px', borderBottom: '1px solid rgba(184,149,42,0.06)', background: isDirty ? 'rgba(201,168,76,0.04)' : '', transition: 'background 0.12s' }}
                  onMouseEnter={e => { if (!isDirty) (e.currentTarget as HTMLElement).style.background = '#FAF7F0' }}
                  onMouseLeave={e => { if (!isDirty) (e.currentTarget as HTMLElement).style.background = '' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{r.flag}</span>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1A1208' }}>{r.code}</div>
                      <div style={{ fontSize: 9.5, color: '#A89970' }}>{r.name.substring(0, 14)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    {r.botRef ? (
                      <>
                        <div style={{ fontFamily: 'monospace', fontSize: 10, color: '#A89970' }}>{r.botRef.toFixed(d)}</div>
                        <div style={{ fontSize: 9, color: r.buyRate > r.botRef ? '#2D7A4F' : '#C0392B' }}>
                          {r.buyRate > r.botRef ? '▲' : '▼'}{Math.abs(r.buyRate - r.botRef).toFixed(d)}
                        </div>
                      </>
                    ) : <span style={{ fontSize: 10, color: '#A89970' }}>—</span>}
                  </div>
                  <div />
                  {/* BUY input */}
                  <div style={{ textAlign: 'center' }}>
                    {canEdit ? (
                      <input value={buyVal} onChange={e => onChange(r.code, 'buy', e.target.value)} style={{ width: '100%', padding: '5px 7px', fontFamily: 'monospace', fontSize: 12.5, textAlign: 'center', background: isDirty ? '#F5E9C6' : '#FAF7F0', border: `1.5px solid ${isDirty ? '#C9A84C' : 'rgba(45,122,79,0.3)'}`, borderRadius: 7, outline: 'none', color: '#2D7A4F', fontWeight: 600 }} />
                    ) : (
                      <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#2D7A4F', fontWeight: 700 }}>{buyVal}</span>
                    )}
                  </div>
                  {/* SELL input */}
                  <div style={{ textAlign: 'center' }}>
                    {canEdit ? (
                      <input value={sellVal} onChange={e => onChange(r.code, 'sell', e.target.value)} style={{ width: '100%', padding: '5px 7px', fontFamily: 'monospace', fontSize: 12.5, textAlign: 'center', background: isDirty ? '#F5E9C6' : '#FAF7F0', border: `1.5px solid ${isDirty ? '#C9A84C' : 'rgba(192,57,43,0.3)'}`, borderRadius: 7, outline: 'none', color: '#C0392B', fontWeight: 600 }} />
                    ) : (
                      <span style={{ fontFamily: 'monospace', fontSize: 13, color: '#C0392B', fontWeight: 700 }}>{sellVal}</span>
                    )}
                  </div>
                  {/* Spread */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: spColor }}>{spread}</div>
                    <div style={{ fontSize: 9, color: '#A89970' }}>spread</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 7px', borderRadius: 99, fontSize: 9.5, fontWeight: 700, background: isDirty ? '#FEF5E7' : '#EAF5EE', color: isDirty ? '#B8720A' : '#2D7A4F', border: `1px solid ${isDirty ? '#F5D08A' : '#B8DEC8'}` }}>
                      {isDirty ? 'แก้ไข' : 'ปกติ'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {canEdit && (
            <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(184,149,42,0.18)', background: '#FAF7F0' }}>
              <div style={{ display: 'flex', gap: 7 }}>
                {[['▲ BUY +0.10','buy',0.10],['▼ BUY -0.10','buy',-0.10],['▲ SELL +0.10','sell',0.10],['▼ SELL -0.10','sell',-0.10]].map(([lbl, field, delta]) => (
                  <button key={lbl as string} onClick={() => {
                    const newEdits: typeof edits = {}
                    rates.filter(c => c.buyRate >= 1).forEach(r => {
                      const prev = edits[r.code] || { buy: r.buyRate.toFixed(dec(r.buyRate)), sell: r.sellRate.toFixed(dec(r.sellRate)) }
                      newEdits[r.code] = { ...prev, [field as string]: (parseFloat(prev[field as 'buy'|'sell']) + (delta as number)).toFixed(2) }
                    })
                    setEdits(p => ({ ...p, ...newEdits }))
                    setDirty(p => new Set([...p, ...rates.filter(c => c.buyRate >= 1).map(r => r.code)]))
                  }} style={{ padding: '5px 11px', borderRadius: 7, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: '1.5px solid rgba(184,149,42,0.35)', background: '#fff', color: '#7A6840', fontFamily: "'Sarabun',sans-serif" }}>{lbl as string}</button>
                ))}
              </div>
              <button onClick={saveAll} disabled={saving || !dirty.size} style={{ ...btnGoldStyle, opacity: (!dirty.size || saving) ? 0.5 : 1 }}>
                💾 บันทึกทุกรายการ
              </button>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

const cardStyle: React.CSSProperties     = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const btn: React.CSSProperties           = { display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
const btnGoldStyle: React.CSSProperties   = { ...btn, background: 'linear-gradient(135deg,#C9A84C,#8A6F20)', color: '#fff', boxShadow: '0 2px 10px rgba(184,149,42,0.3)' }
const btnOutlineStyle: React.CSSProperties = { ...btn, background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', color: '#7A6840' }
const filterInput: React.CSSProperties   = { padding: '6px 10px', background: '#fff', border: '1.5px solid rgba(184,149,42,0.35)', borderRadius: 8, fontSize: 12, color: '#1A1208', fontFamily: "'Sarabun',sans-serif", outline: 'none' }
