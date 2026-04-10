// src/app/receipt/page.tsx
'use client'
import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import AppLayout from '@/components/layout/AppLayout'
import type { Currency } from '@/types'

interface ReceiptData {
  refNo: string
  date: string
  type: 'BUY' | 'SELL'
  currency: string
  flag: string
  amount: number
  rate: number
  total: number
  custName: string
  custNat: string
  docNo: string
  remark: string
  branch: string
  staff: string
  kycRequired: boolean
}

function genRef() { return 'TT' + Date.now().toString().slice(-8) }
function todayTH() {
  const d = new Date()
  return `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()+543} ${d.toTimeString().slice(0,5)} น.`
}

function ReceiptPageInner() {
  const params = useSearchParams()
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [rxType, setRxType]         = useState<'BUY' | 'SELL'>('BUY')
  const [curCode, setCurCode]       = useState('USD')
  const [amount, setAmount]         = useState('')
  const [rate, setRate]             = useState('')
  const [total, setTotal]           = useState(0)
  const [custName, setCustName]     = useState('')
  const [custNat, setCustNat]       = useState('Thai')
  const [docNo, setDocNo]           = useState('')
  const [remark, setRemark]         = useState('TOURISM')
  const [staff, setStaff]           = useState('')
  const [saving, setSaving]         = useState(false)
  const [savedRef, setSavedRef]     = useState<string | null>(null)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/rates').then(r => r.json()).then(d => {
      if (d.rates) setCurrencies(d.rates.filter((c: Currency) => !c.tier))
    })
    fetch('/api/auth/me').then(r => r.json()).then(d => { if (d.user) setStaff(d.user.nick) })

    // Pre-fill from OCR params
    if (params.get('name'))   setCustName(params.get('name') || '')
    if (params.get('nat'))    setCustNat(params.get('nat') || 'Thai')
    if (params.get('docNo'))  setDocNo(params.get('docNo') || '')
  }, [])

  useEffect(() => {
    const cur = currencies.find(c => c.code === curCode)
    if (!cur) return
    const r = rxType === 'BUY' ? cur.buyRate : cur.sellRate
    setRate(r.toFixed(r < 1 ? 4 : 2))
  }, [curCode, rxType, currencies])

  useEffect(() => {
    const a = parseFloat(amount) || 0
    const r = parseFloat(rate) || 0
    setTotal(a * r)
  }, [amount, rate])

  const kycRequired = total >= 450000
  const cur = currencies.find(c => c.code === curCode)

  const receiptData: ReceiptData = {
    refNo: savedRef || genRef(),
    date: todayTH(), type: rxType,
    currency: curCode, flag: cur?.flag || '',
    amount: parseFloat(amount) || 0,
    rate: parseFloat(rate) || 0, total,
    custName: custName || '—', custNat,
    docNo: docNo || '—', remark, branch: 'B1', staff,
    kycRequired,
  }

  const saveAndPrint = async () => {
    if (!amount || parseFloat(amount) <= 0) return
    setSaving(true)
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: rxType, currencyCode: curCode,
          foreignAmount: parseFloat(amount), rate: parseFloat(rate), thbAmount: total,
          customerName: custName, customerNat: custNat,
          docType: 'passport', docNumber: docNo, remark,
        }),
      })
      const data = await res.json()
      if (res.ok) { setSavedRef(data.refNo); doPrint() }
    } finally { setSaving(false) }
  }

  const doPrint = () => {
    const content = printRef.current?.innerHTML
    if (!content) return
    const win = window.open('', '_blank', 'width=400,height=700')
    if (!win) return
    win.document.write(`<!DOCTYPE html><html><head>
      <meta charset="UTF-8">
      <title>ใบเสร็จ ${receiptData.refNo}</title>
      <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">
      <style>
        body{margin:0;padding:0;background:white;font-family:'Sarabun',sans-serif;}
        @media print{@page{size:80mm auto;margin:0}body{width:80mm}}
      </style>
      </head><body>${content}</body></html>`)
    win.document.close()
    win.onload = () => { win.print(); win.close() }
  }

  const fmt = (n: number) => n.toLocaleString('th-TH', { minimumFractionDigits: 2 })

  return (
    <AppLayout>
      <div style={{ animation: 'fadeUp 0.25s ease' }}>
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>🧾 ออกใบเสร็จรับเงิน</div>
          <div style={{ fontSize: 13, color: '#7A6840' }}>พิมพ์ Thermal 80mm · Export PDF · ส่ง Email</div>
          <div style={{ width: 48, height: 3, background: 'linear-gradient(90deg,#C9A84C,#E8C97A)', borderRadius: 99, marginTop: 10 }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 18 }}>

          {/* ── FORM ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={cardStyle}>
              <div style={cardHdStyle}><div style={cardTitleStyle}>รายละเอียดรายการ</div></div>
              <div style={{ padding: 18 }}>
                {/* BUY/SELL toggle */}
                <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                  {(['BUY', 'SELL'] as const).map(t => (
                    <button key={t} onClick={() => setRxType(t)} style={{
                      flex: 1, padding: 12, borderRadius: 11, cursor: 'pointer',
                      border: `2px solid ${rxType === t ? (t === 'BUY' ? '#B8DEC8' : '#F0B8B3') : 'rgba(184,149,42,0.18)'}`,
                      background: rxType === t ? (t === 'BUY' ? '#EAF5EE' : '#FDECEA') : '#FAF7F0',
                      fontFamily: "'Sarabun',sans-serif", transition: 'all 0.2s', textAlign: 'center',
                      boxShadow: rxType === t ? `0 0 0 3px ${t === 'BUY' ? 'rgba(45,122,79,0.12)' : 'rgba(192,57,43,0.12)'}` : 'none',
                    }}>
                      <div style={{ fontSize: 20, marginBottom: 3 }}>{t === 'BUY' ? '💚' : '❤️'}</div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: t === 'BUY' ? '#2D7A4F' : '#C0392B' }}>
                        {t === 'BUY' ? 'ซื้อเงินตปท. (BUY)' : 'ขายเงินตปท. (SELL)'}
                      </div>
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 13 }}>
                  <div><label style={lblStyle}>สกุลเงิน</label>
                    <select value={curCode} onChange={e => setCurCode(e.target.value)} style={selectStyle}>
                      {currencies.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
                    </select>
                  </div>
                  <div><label style={lblStyle}>จำนวน</label>
                    <input value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="0.00" style={inputStyle} />
                  </div>
                  <div><label style={lblStyle}>อัตรา</label>
                    <input value={rate} onChange={e => setRate(e.target.value)} type="number" step="0.0001" style={inputStyle} />
                  </div>
                </div>

                {/* Total */}
                <div style={{ background: '#F5E9C6', border: '2px solid rgba(184,149,42,0.35)', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 10, color: '#7A6840', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.6px' }}>ยอดรวม THB ({rxType})</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 24, fontWeight: 800, color: '#1A1208' }}>฿{fmt(total)}</div>
                </div>

                {kycRequired && (
                  <div style={{ background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 10, padding: '10px 14px', display: 'flex', gap: 9, marginBottom: 16 }}>
                    <span style={{ fontSize: 16 }}>🚨</span>
                    <div><div style={{ fontSize: 12.5, fontWeight: 700, color: '#C0392B' }}>ต้องทำ KYC</div>
                      <div style={{ fontSize: 11, color: '#7A6840' }}>ยอดเกิน ฿450,000 · ตาม ธปท. 16/2566</div>
                    </div>
                  </div>
                )}

                <hr style={{ border: 'none', borderTop: '1px solid rgba(184,149,42,0.18)', margin: '0 0 14px' }} />
                <div style={{ fontSize: 11, fontWeight: 700, color: '#7A6840', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: 12 }}>ข้อมูลลูกค้า</div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 13 }}>
                  <div><label style={lblStyle}>ชื่อ-นามสกุล</label><input value={custName} onChange={e => setCustName(e.target.value)} placeholder="Full name" style={inputStyle} /></div>
                  <div><label style={lblStyle}>สัญชาติ</label>
                    <select value={custNat} onChange={e => setCustNat(e.target.value)} style={selectStyle}>
                      {['Thai','Chinese','Japanese','American','British','Korean','French','German','Other'].map(n => <option key={n}>{n}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 13 }}>
                  <div><label style={lblStyle}>เลขเอกสาร</label><input value={docNo} onChange={e => setDocNo(e.target.value)} placeholder="Passport / ID No." style={{ ...inputStyle, fontFamily: 'monospace' }} /></div>
                  <div><label style={lblStyle}>Remark Code</label>
                    <select value={remark} onChange={e => setRemark(e.target.value)} style={selectStyle}>
                      {['TOURISM','EXPORT','BUSINESS (BI)','REMITTANCE','OTHER'].map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                  <button onClick={saveAndPrint} disabled={saving} style={{ ...btnGoldStyle, justifyContent: 'center', padding: 12, gridColumn: '1/-1', opacity: saving ? 0.7 : 1 }}>
                    {saving ? '⏳ กำลังบันทึก...' : '🖨️ บันทึก + พิมพ์ใบเสร็จ'}
                  </button>
                  <button onClick={doPrint} style={{ ...btnOutlineStyle, justifyContent: 'center', padding: 10 }}>🖨️ พิมพ์ตัวอย่าง</button>
                  <button onClick={() => window.open(`/api/reports?format=excel&from=${new Date().toISOString().slice(0,10)}&to=${new Date().toISOString().slice(0,10)}`, '_blank')} style={{ ...btnGreenStyle, justifyContent: 'center', padding: 10 }}>📥 Export Excel</button>
                </div>
              </div>
            </div>
          </div>

          {/* ── RECEIPT PREVIEW ── */}
          <div>
            <div style={cardStyle}>
              <div style={cardHdStyle}>
                <div><div style={cardTitleStyle}>ตัวอย่างใบเสร็จ</div><div style={{ fontSize: 11, color: '#A89970', marginTop: 2 }}>Real-time preview</div></div>
                <button onClick={doPrint} style={{ ...btnOutlineStyle, fontSize: 11 }}>🖨️ พิมพ์</button>
              </div>
              <div style={{ padding: 16, background: '#F4EFE4', display: 'flex', justifyContent: 'center' }}>
                <div ref={printRef} style={{ width: 295, background: '#fff', fontFamily: "'Sarabun',sans-serif", fontSize: 12, color: '#1A1208', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                  <ReceiptTemplate data={receiptData} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

// ── Receipt Template ──────────────────────────────────────
function ReceiptTemplate({ data }: { data: ReceiptData }) {
  const fmt = (n: number, d = 2) => n.toLocaleString('th-TH', { minimumFractionDigits: d })
  const dec = data.rate < 1 ? 4 : 2
  const typeLabel = data.type === 'BUY' ? 'ซื้อเงินตปท.' : 'ขายเงินตปท.'
  const typeEn    = data.type === 'BUY' ? 'FOREIGN CURRENCY PURCHASE' : 'FOREIGN CURRENCY SALE'

  return (
    <div>
      {/* Header */}
      <div style={{ textAlign: 'center', padding: '18px 14px 12px', borderBottom: '2px dashed #E0D5B8' }}>
        <div style={{ width: 44, height: 44, margin: '0 auto 10px', background: 'linear-gradient(145deg,#C9A84C,#8A6F20)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Cormorant Garamond',serif", fontSize: 22, fontWeight: 700, color: '#fff' }}>T</div>
        <div style={{ fontSize: 15, fontWeight: 800, color: '#1A1208', letterSpacing: '.3px' }}>T.T. Currency Exchange</div>
        <div style={{ fontSize: 9, color: '#7A6840', marginTop: 3, lineHeight: 1.6 }}>
          บริษัท ทีที เคอร์เรนซี่ เอ็กซ์เชนจ์ จำกัด<br/>
          ใบอนุญาต ธปท. เลขที่ CC-2024-XXXX
        </div>
        <div style={{ marginTop: 9, display: 'inline-block', padding: '3px 14px', background: '#F5E9C6', border: '1.5px solid #C9A84C', borderRadius: 99, fontSize: 10, fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase' as const, color: '#8A6F20' }}>
          {typeEn}
        </div>
      </div>

      {/* Ref */}
      <div style={{ textAlign: 'center', padding: '10px 14px', borderBottom: '1px solid #EDE6D6', background: '#FAF7F0' }}>
        <div style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 700 }}>{data.refNo}</div>
        <div style={{ fontSize: 9.5, color: '#A89970', marginTop: 2 }}>{data.date}</div>
      </div>

      {/* Body */}
      <div style={{ padding: '12px 14px' }}>
        <SectionTitle>ข้อมูลลูกค้า · Customer</SectionTitle>
        <RcpRow k="ชื่อ-นามสกุล" v={data.custName} />
        <RcpRow k="สัญชาติ"       v={data.custNat} />
        <RcpRow k="เลขเอกสาร"    v={data.docNo} mono />

        <div style={{ margin: '10px 0 0' }}>
          <SectionTitle>รายการแลกเงิน · Transaction</SectionTitle>
          <div style={{ background: 'linear-gradient(135deg,#F5E9C6,#FAF7F0)', border: '1.5px solid #C9A84C', borderRadius: 10, padding: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
              <span>{data.type === 'BUY' ? '💚' : '❤️'}</span>
              <span style={{ color: data.type === 'BUY' ? '#2D7A4F' : '#C0392B' }}>{typeLabel}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11 }}>
              <span style={{ color: '#7A6840' }}>{data.flag} {data.currency}</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{fmt(data.amount)}</span>
            </div>
            <div style={{ textAlign: 'center', fontSize: 9.5, color: '#7A6840', borderTop: '1px dashed #E0D5B8', borderBottom: '1px dashed #E0D5B8', padding: '5px 0', margin: '6px 0' }}>
              อัตรา: 1 {data.currency} = ฿{data.rate.toFixed(dec)}
            </div>
            <div style={{ background: '#1A1208', borderRadius: 8, padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>รับเงิน (THB)</span>
              <span style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 800, color: '#E8C97A' }}>฿{fmt(data.total)}</span>
            </div>
          </div>
        </div>

        {data.kycRequired && (
          <div style={{ margin: '10px 0', padding: '8px 10px', background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 8, textAlign: 'center', fontSize: 10, color: '#C0392B', fontWeight: 700 }}>
            <div style={{ display: 'inline-block', padding: '1px 8px', background: '#C0392B', color: '#fff', borderRadius: 99, fontSize: 9, fontWeight: 800, letterSpacing: 1, marginBottom: 3 }}>⚠ KYC REQUIRED</div>
            <div>รายการนี้ต้องยืนยันตัวตน · ธปท. 16/2566</div>
          </div>
        )}

        <div style={{ borderTop: '1px dashed #E0D5B8', margin: '10px 0' }} />
        <SectionTitle>ข้อมูลอื่น · Other</SectionTitle>
        <RcpRow k="วัตถุประสงค์" v={data.remark} />
        <RcpRow k="พนักงาน"     v={data.staff} />
        <RcpRow k="สาขา"        v={`${data.branch} สาขาหลัก`} />
      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '12px 14px', borderTop: '2px dashed #E0D5B8', background: '#FAF7F0' }}>
        {/* Mini QR placeholder */}
        <div style={{ width: 56, height: 56, margin: '0 auto 8px', background: '#1A1208', borderRadius: 7, display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', padding: 5, gap: 1.5 }}>
          {Array.from({ length: 49 }, (_, i) => (
            <div key={i} style={{ borderRadius: 1, background: Math.random() > 0.45 ? '#fff' : '#1A1208' }} />
          ))}
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: 7, color: '#A89970', marginBottom: 7, letterSpacing: 1.5 }}>||||| {data.refNo} |||||</div>
        <div style={{ fontSize: 10, color: '#7A6840', lineHeight: 1.7 }}>
          ขอบคุณที่ใช้บริการ<br/>
          <strong>T.T. Currency Exchange</strong><br/>
          <span style={{ fontSize: 9 }}>เอกสารนี้ออกโดยระบบคอมพิวเตอร์</span>
        </div>
        {!data.kycRequired && (
          <div style={{ marginTop: 8, display: 'inline-block', padding: '3px 10px', background: '#EAF5EE', border: '1px solid #B8DEC8', borderRadius: 7, fontSize: 9.5, color: '#2D7A4F', fontWeight: 700 }}>
            ✓ ตรวจสอบแล้ว · KYC ไม่จำเป็น
          </div>
        )}
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase' as const, color: '#B8952A', marginBottom: 7, paddingBottom: 5, borderBottom: '1px solid #EDE6D6' }}>{children}</div>
}

function RcpRow({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11 }}>
      <span style={{ color: '#7A6840' }}>{k}</span>
      <span style={{ fontWeight: 600, textAlign: 'right', maxWidth: '55%', wordBreak: 'break-word', fontFamily: mono ? 'monospace' : 'inherit' }}>{v}</span>
    </div>
  )
}

export default function ReceiptPage() {
  return (
    <Suspense fallback={<AppLayout><div style={{ padding: 40, textAlign: 'center', color: '#7A6840' }}>กำลังโหลด...</div></AppLayout>}>
      <ReceiptPageInner />
    </Suspense>
  )
}

const cardStyle: React.CSSProperties     = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const cardHdStyle: React.CSSProperties   = { padding: '14px 18px 12px', borderBottom: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,#fff,#FAF7F0)' }
const cardTitleStyle: React.CSSProperties = { fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 700, color: '#1A1208' }
const lblStyle: React.CSSProperties      = { display: 'block', fontSize: 10.5, fontWeight: 700, color: '#7A6840', letterSpacing: '.5px', textTransform: 'uppercase', marginBottom: 5 }
const inputStyle: React.CSSProperties    = { width: '100%', padding: '9px 13px', background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', borderRadius: 9, fontSize: 13, color: '#1A1208', fontFamily: "'Sarabun',sans-serif", outline: 'none' }
const selectStyle: React.CSSProperties   = { ...inputStyle }
const btn: React.CSSProperties           = { display: 'flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
const btnGoldStyle: React.CSSProperties   = { ...btn, background: 'linear-gradient(135deg,#C9A84C,#8A6F20)', color: '#fff', boxShadow: '0 2px 10px rgba(184,149,42,0.3)' }
const btnOutlineStyle: React.CSSProperties = { ...btn, background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', color: '#7A6840' }
const btnGreenStyle: React.CSSProperties  = { ...btn, background: '#EAF5EE', border: '1px solid #B8DEC8', color: '#2D7A4F' }
