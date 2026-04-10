// src/app/transaction/page.tsx
'use client'
import { useEffect, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import type { Currency } from '@/types'

export default function TransactionPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [txType, setTxType]         = useState<'BUY' | 'SELL'>('BUY')
  const [curCode, setCurCode]       = useState('USD')
  const [amount, setAmount]         = useState('')
  const [rate, setRate]             = useState('')
  const [thb, setThb]               = useState(0)
  const [custName, setCustName]     = useState('')
  const [custNat, setCustNat]       = useState('Thai')
  const [docType, setDocType]       = useState('passport')
  const [docNo, setDocNo]           = useState('')
  const [remark, setRemark]         = useState('TOURISM')
  const [loading, setLoading]       = useState(false)
  const [success, setSuccess]       = useState<string | null>(null)
  const [error, setError]           = useState('')

  useEffect(() => {
    fetch('/api/rates')
      .then(r => r.json())
      .then(d => { if (d.rates) setCurrencies(d.rates) })
  }, [])

  useEffect(() => {
    const cur = currencies.find(c => c.code === curCode)
    if (!cur) return
    const r = txType === 'BUY' ? cur.buyRate : cur.sellRate
    setRate(r.toFixed(r < 1 ? 4 : 2))
  }, [curCode, txType, currencies])

  useEffect(() => {
    const a = parseFloat(amount) || 0
    const r = parseFloat(rate) || 0
    setThb(a * r)
  }, [amount, rate])

  const kycRequired = thb >= 450000

  const submit = async () => {
    if (!amount || parseFloat(amount) <= 0) { setError('กรุณากรอกจำนวนเงิน'); return }
    setLoading(true); setError(''); setSuccess(null)
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: txType, currencyCode: curCode,
          foreignAmount: parseFloat(amount),
          rate: parseFloat(rate), thbAmount: thb,
          customerName: custName, customerNat: custNat,
          docType, docNumber: docNo, remark,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'เกิดข้อผิดพลาด'); return }
      setSuccess(`✅ บันทึกสำเร็จ เลขที่: ${data.refNo}`)
      setAmount(''); setDocNo(''); setCustName('')
    } catch { setError('ไม่สามารถเชื่อมต่อได้') }
    finally { setLoading(false) }
  }

  const cur = currencies.find(c => c.code === curCode)
  const dec = cur && cur.buyRate < 1 ? 4 : 2

  return (
    <AppLayout>
      <div style={{ maxWidth: 900, animation: 'fadeUp 0.25s ease' }}>
        {/* Alert */}
        <div style={{ background: '#FEF5E7', border: '1px solid #F5D08A', borderRadius: 11, padding: '11px 15px', display: 'flex', gap: 10, marginBottom: 18 }}>
          <span>💡</span>
          <div style={{ fontSize: 12, color: '#7A6840' }}>เกิน <strong>฿450,000</strong> ต้องทำ KYC · EXPORT ทุกรายการต้องมี Remark · ตาม ธปท. 16/2566</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
          {/* Form */}
          <div style={cardStyle}>
            <div style={cardHdStyle}>
              <div style={cardTitleStyle}>💱 บันทึกรายการแลกเงิน</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <TxTypeBtn label="🟢 ซื้อ (BUY)" active={txType === 'BUY'} color="green" onClick={() => setTxType('BUY')} />
                <TxTypeBtn label="🔴 ขาย (SELL)" active={txType === 'SELL'} color="red" onClick={() => setTxType('SELL')} />
              </div>
            </div>
            <div style={{ padding: 20 }}>
              {success && <div style={{ background: '#EAF5EE', border: '1px solid #B8DEC8', borderRadius: 9, padding: '10px 14px', fontSize: 12.5, color: '#2D7A4F', fontWeight: 600, marginBottom: 14 }}>{success}</div>}
              {error   && <div style={{ background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 9, padding: '10px 14px', fontSize: 12, color: '#C0392B', marginBottom: 14 }}>❌ {error}</div>}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 13 }}>
                <div>
                  <label style={lblStyle}>สกุลเงิน</label>
                  <select value={curCode} onChange={e => setCurCode(e.target.value)} style={selectStyle}>
                    {currencies.filter(c => !c.tier).map(c => (
                      <option key={c.code} value={c.code}>{c.flag} {c.code} — {c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={lblStyle}>อัตรา ({txType})</label>
                  <input value={rate} onChange={e => setRate(e.target.value)} type="number" step="0.0001" style={inputStyle} />
                </div>
              </div>

              <div style={{ marginBottom: 13 }}>
                <label style={lblStyle}>จำนวนเงินต่างประเทศ</label>
                <input value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="0.00" style={{ ...inputStyle, fontSize: 16 }} />
              </div>

              {/* Result box */}
              <div style={{ background: '#F5E9C6', border: '2px solid rgba(184,149,42,0.35)', borderRadius: 12, padding: 14, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#7A6840', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 3 }}>อัตรา ({txType})</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 700, color: '#8A6F20' }}>฿{parseFloat(rate || '0').toFixed(dec)} / {curCode}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 10, color: '#7A6840', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 3 }}>รับเงิน (THB)</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 26, fontWeight: 800, color: '#1A1208' }}>฿{thb.toLocaleString('th-TH', { minimumFractionDigits: 2 })}</div>
                  </div>
                </div>
              </div>

              {/* KYC warning */}
              {kycRequired && (
                <div style={{ background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 10, padding: '11px 14px', display: 'flex', gap: 9, marginBottom: 14 }}>
                  <span style={{ fontSize: 16 }}>🚨</span>
                  <div><div style={{ fontSize: 12.5, fontWeight: 700, color: '#C0392B' }}>ต้องทำ KYC!</div>
                    <div style={{ fontSize: 11, color: '#7A6840' }}>ยอดเกิน ฿450,000 — กรุณากรอกข้อมูลลูกค้าให้ครบ</div>
                  </div>
                </div>
              )}

              <hr style={{ border: 'none', borderTop: '1px solid rgba(184,149,42,0.18)', margin: '14px 0' }} />
              <div style={{ fontSize: 11, fontWeight: 700, color: '#7A6840', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 10 }}>ข้อมูลลูกค้า</div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 13 }}>
                <div><label style={lblStyle}>ชื่อ-นามสกุล</label><input value={custName} onChange={e => setCustName(e.target.value)} placeholder="Full name" style={inputStyle} /></div>
                <div><label style={lblStyle}>สัญชาติ</label>
                  <select value={custNat} onChange={e => setCustNat(e.target.value)} style={selectStyle}>
                    {['Thai','Chinese','Japanese','American','British','Korean','French','German','Other'].map(n => <option key={n}>{n}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 13 }}>
                <div><label style={lblStyle}>ประเภทเอกสาร</label>
                  <select value={docType} onChange={e => setDocType(e.target.value)} style={selectStyle}>
                    <option value="passport">Passport</option>
                    <option value="thai-id">บัตรประชาชนไทย</option>
                    <option value="work-permit">Work Permit</option>
                  </select>
                </div>
                <div><label style={lblStyle}>เลขที่เอกสาร</label><input value={docNo} onChange={e => setDocNo(e.target.value)} placeholder="Document No." style={{ ...inputStyle, fontFamily: 'monospace' }} /></div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={lblStyle}>Remark Code</label>
                <select value={remark} onChange={e => setRemark(e.target.value)} style={selectStyle}>
                  {['TOURISM','EXPORT','BUSINESS (BI)','REMITTANCE','OTHER'].map(r => <option key={r}>{r}</option>)}
                </select>
              </div>

              <button onClick={submit} disabled={loading} style={{
                width: '100%', padding: 13, borderRadius: 11, border: 'none',
                background: loading ? '#ccc' : 'linear-gradient(135deg,#C9A84C,#8A6F20)',
                color: '#fff', fontSize: 14, fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: "'Sarabun',sans-serif",
                boxShadow: loading ? 'none' : '0 4px 14px rgba(184,149,42,0.35)',
              }}>
                {loading ? '⏳ กำลังบันทึก...' : '✓ ยืนยันและบันทึกรายการ'}
              </button>
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={cardStyle}>
              <div style={cardHdStyle}><div style={cardTitleStyle}>อัตราอ้างอิง</div></div>
              {currencies.filter(c => !c.tier).slice(0, 6).map(c => (
                <div key={c.code} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderBottom: '1px solid rgba(184,149,42,0.07)', cursor: 'pointer' }}
                  onClick={() => setCurCode(c.code)}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = '#FAF7F0'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}>
                  <span style={{ fontSize: 15 }}>{c.flag}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, flex: 1, color: c.code === curCode ? '#B8952A' : '#1A1208' }}>{c.code}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#2D7A4F', fontWeight: 600 }}>{c.buyRate.toFixed(c.buyRate < 1 ? 4 : 2)}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#C0392B', fontWeight: 600 }}>{c.sellRate.toFixed(c.sellRate < 1 ? 4 : 2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function TxTypeBtn({ label, active, color, onClick }: any) {
  const colors = { green: { active: '#EAF5EE', border: '#B8DEC8', text: '#2D7A4F' }, red: { active: '#FDECEA', border: '#F0B8B3', text: '#C0392B' } }
  const c = colors[color as 'green' | 'red']
  return (
    <button onClick={onClick} style={{ padding: '7px 12px', borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: "'Sarabun',sans-serif", border: `2px solid ${active ? c.border : 'rgba(184,149,42,0.18)'}`, background: active ? c.active : '#FAF7F0', color: active ? c.text : '#7A6840', transition: 'all 0.2s' }}>{label}</button>
  )
}

const cardStyle: React.CSSProperties = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const cardHdStyle: React.CSSProperties = { padding: '14px 18px 12px', borderBottom: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,#fff,#FAF7F0)' }
const cardTitleStyle: React.CSSProperties = { fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 700, color: '#1A1208' }
const lblStyle: React.CSSProperties = { display: 'block', fontSize: 10.5, fontWeight: 700, color: '#7A6840', letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 5 }
const inputStyle: React.CSSProperties = { width: '100%', padding: '9px 13px', background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', borderRadius: 9, fontSize: 13, color: '#1A1208', fontFamily: "'Sarabun',sans-serif", outline: 'none' }
const selectStyle: React.CSSProperties = { width: '100%', padding: '9px 13px', background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', borderRadius: 9, fontSize: 13, color: '#1A1208', fontFamily: "'Sarabun',sans-serif", outline: 'none' }
