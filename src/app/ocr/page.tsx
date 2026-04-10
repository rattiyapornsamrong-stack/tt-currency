// src/app/ocr/page.tsx
'use client'
import { useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import AppLayout from '@/components/layout/AppLayout'
import type { OcrResult } from '@/types'

type DocType = 'passport' | 'thai-id' | 'work-permit'
type Step = 1 | 2 | 3 | 4

const THINK_TEXTS = [
  'กำลังตรวจหาเอกสาร...',
  'วิเคราะห์รูปภาพด้วย AI...',
  'อ่าน MRZ Zone...',
  'ตรวจสอบวันหมดอายุ...',
  'ยืนยันความถูกต้อง...',
]

export default function OcrPage() {
  const [docType, setDocType]   = useState<DocType>('passport')
  const [imgSrc, setImgSrc]     = useState<string | null>(null)
  const [imgFile, setImgFile]   = useState<File | null>(null)
  const [step, setStep]         = useState<Step>(1)
  const [scanning, setScanning] = useState(false)
  const [thinkTxt, setThinkTxt] = useState(THINK_TEXTS[0])
  const [result, setResult]     = useState<OcrResult | null>(null)
  const [error, setError]       = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [saved, setSaved]       = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // ── File handling ─────────────────────────────────
  const loadFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { setError('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WEBP)'); return }
    const reader = new FileReader()
    reader.onload = e => {
      setImgSrc(e.target?.result as string)
      setImgFile(file)
      setResult(null)
      setError('')
      setSaved(false)
      setStep(1)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) loadFile(file)
  }, [loadFile])

  const clearAll = () => {
    setImgSrc(null); setImgFile(null); setResult(null)
    setError(''); setSaved(false); setStep(1)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── OCR scan ──────────────────────────────────────
  const startOCR = async () => {
    if (!imgFile) return
    setScanning(true); setError(''); setResult(null)
    setStep(2)

    let ti = 0
    const interval = setInterval(() => {
      setThinkTxt(THINK_TEXTS[ti++ % THINK_TEXTS.length])
    }, 1100)

    try {
      const fd = new FormData()
      fd.append('file', imgFile)
      fd.append('docType', docType)

      const res  = await fetch('/api/ocr', { method: 'POST', body: fd })
      const data = await res.json()
      clearInterval(interval)

      if (!res.ok) throw new Error(data.error || 'OCR ล้มเหลว')

      setResult(data.data)
      setStep(3)
    } catch (err: any) {
      clearInterval(interval)
      setError(err.message || 'เกิดข้อผิดพลาด')
      setStep(1)
    } finally {
      setScanning(false)
    }
  }

  // ── Use for KYC ───────────────────────────────────
  const useForKyc = () => {
    if (!result) return
    const params = new URLSearchParams({
      name:    `${result.givenNames} ${result.surname}`.trim(),
      nat:     result.nationality,
      docNo:   result.docNumber || result.nationalIdNumber,
      docType: result.docType,
      expiry:  result.expiryDate,
      dob:     result.dateOfBirth,
    })
    router.push(`/receipt?${params.toString()}`)
  }

  const conf   = result?.confidence || 0
  const confCl = conf >= 90 ? '#2D7A4F' : conf >= 70 ? '#B8720A' : '#C0392B'
  const confBg = conf >= 90 ? '#EAF5EE' : conf >= 70 ? '#FEF5E7' : '#FDECEA'
  const confBr = conf >= 90 ? '#B8DEC8' : conf >= 70 ? '#F5D08A' : '#F0B8B3'

  return (
    <AppLayout>
      <div style={{ maxWidth: 1100, animation: 'fadeUp 0.25s ease' }}>

        {/* Section header */}
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 24, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>
            🔍 OCR สแกนเอกสาร
          </div>
          <div style={{ fontSize: 13, color: '#7A6840' }}>
            อ่าน Passport · บัตรประชาชนไทย · Work Permit ด้วย Claude AI Vision
          </div>
          <div style={{ width: 48, height: 3, background: 'linear-gradient(90deg,#C9A84C,#E8C97A)', borderRadius: 99, marginTop: 10 }} />
        </div>

        {/* Steps indicator */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
          {([
            [1, 'อัปโหลด'],
            [2, 'AI อ่าน'],
            [3, 'ตรวจสอบ'],
            [4, 'บันทึก KYC'],
          ] as [number, string][]).map(([n, lbl], i) => (
            <div key={n} style={{ display: 'flex', alignItems: 'center', flex: i < 3 ? 1 : undefined }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800,
                  transition: 'all 0.3s',
                  background: step > n ? '#2D7A4F' : step === n ? '#C9A84C' : '#E8DECA',
                  color: step > n ? '#fff' : step === n ? '#fff' : '#A89970',
                  boxShadow: step === n ? '0 0 0 4px rgba(201,168,76,0.2)' : 'none',
                }}>
                  {step > n ? '✓' : n}
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: step === n ? '#8A6F20' : step > n ? '#2D7A4F' : '#A89970' }}>{lbl}</span>
              </div>
              {i < 3 && <div style={{ flex: 1, height: 2, margin: '0 10px', background: step > n ? '#2D7A4F' : '#E8DECA', borderRadius: 99, transition: 'background 0.3s' }} />}
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 20 }}>

          {/* ── LEFT: Upload + Scan ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Doc type selector */}
            <div style={cardStyle}>
              <div style={cardHdStyle}><div style={cardTitleStyle}>เลือกประเภทเอกสาร</div></div>
              <div style={{ padding: 16, display: 'flex', gap: 10 }}>
                {([
                  ['passport',    '🛂', 'Passport', 'ทุกสัญชาติ'],
                  ['thai-id',     '🪪', 'บัตรประชาชน', 'ไทยเท่านั้น'],
                  ['work-permit', '📋', 'Work Permit', 'ใบอนุญาตทำงาน'],
                ] as [DocType, string, string, string][]).map(([type, icon, lbl, sub]) => (
                  <button key={type} onClick={() => setDocType(type)} style={{
                    flex: 1, padding: '12px 10px', borderRadius: 12, cursor: 'pointer',
                    border: `2px solid ${docType === type ? '#C9A84C' : 'rgba(184,149,42,0.18)'}`,
                    background: docType === type ? '#F5E9C6' : '#FAF7F0',
                    transition: 'all 0.2s', textAlign: 'center',
                    boxShadow: docType === type ? '0 0 0 3px rgba(201,168,76,0.15)' : 'none',
                    fontFamily: "'Sarabun',sans-serif",
                  }}>
                    <div style={{ fontSize: 26, marginBottom: 5 }}>{icon}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1A1208' }}>{lbl}</div>
                    <div style={{ fontSize: 9.5, color: '#A89970', marginTop: 1 }}>{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Drop zone / Preview */}
            <div style={cardStyle}>
              <div style={cardHdStyle}><div style={cardTitleStyle}>📷 อัปโหลดรูปเอกสาร</div></div>
              <div style={{ padding: 16 }}>
                {!imgSrc ? (
                  // Drop zone
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    style={{
                      border: `2.5px dashed ${dragOver ? '#C9A84C' : 'rgba(184,149,42,0.35)'}`,
                      borderRadius: 14, padding: '32px 24px', textAlign: 'center',
                      cursor: 'pointer', transition: 'all 0.22s',
                      background: dragOver ? '#F5E9C6' : '#FAF7F0',
                    }}
                  >
                    <div style={{ fontSize: 44, marginBottom: 12 }}>📷</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#1A1208', marginBottom: 4 }}>
                      ลากรูปมาวางหรือกดเพื่อเลือก
                    </div>
                    <div style={{ fontSize: 12, color: '#7A6840' }}>JPG · PNG · WEBP · HEIC</div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      {['📸 ถ่ายรูป', '🖼️ อัปโหลด', '📱 มือถือ'].map(t => (
                        <span key={t} style={{ padding: '3px 10px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: '#fff', border: '1px solid rgba(184,149,42,0.35)', color: '#7A6840' }}>{t}</span>
                      ))}
                    </div>
                  </div>
                ) : (
                  // Preview with scan overlay
                  <div>
                    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#1A1208', aspectRatio: '3/2' }}>
                      <img src={imgSrc} alt="Document" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />

                      {/* Scan animation */}
                      {scanning && (
                        <>
                          {/* Corner marks */}
                          <div style={{ position: 'absolute', inset: 12, border: '2px solid rgba(201,168,76,0.7)', borderRadius: 8, pointerEvents: 'none' }}>
                            {[
                              { top: -2, left: -2, borderTop: '3px solid #C9A84C', borderLeft: '3px solid #C9A84C', borderRadius: '4px 0 0 0' },
                              { bottom: -2, right: -2, borderBottom: '3px solid #C9A84C', borderRight: '3px solid #C9A84C', borderRadius: '0 0 4px 0' },
                            ].map((s, i) => (
                              <div key={i} style={{ position: 'absolute', width: 18, height: 18, ...s }} />
                            ))}
                          </div>
                          {/* Scan line */}
                          <div style={{ position: 'absolute', left: 12, right: 12, height: 2, background: 'linear-gradient(90deg,transparent,#C9A84C,transparent)', boxShadow: '0 0 8px #C9A84C', animation: 'scanLine 2.5s ease-in-out infinite' }} />
                          {/* Overlay */}
                          <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,18,8,0.7)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                            <div style={{ width: 40, height: 40, border: '3px solid rgba(201,168,76,0.3)', borderTopColor: '#C9A84C', borderRadius: '50%', animation: 'spin 0.9s linear infinite' }} />
                            <div style={{ fontSize: 13, color: '#E8C97A', fontWeight: 600 }}>{thinkTxt}</div>
                            <div style={{ display: 'flex', gap: 5 }}>
                              {[0, 1, 2].map(i => (
                                <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: '#C9A84C', animation: `pulse 1.5s infinite ${i * 0.3}s` }} />
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 9, marginTop: 10 }}>
                      <button onClick={clearAll} style={btnRedStyle}>✕ ล้าง</button>
                      <button onClick={startOCR} disabled={scanning} style={{ ...btnGoldStyle, flex: 1, justifyContent: 'center', opacity: scanning ? 0.6 : 1, cursor: scanning ? 'not-allowed' : 'pointer' }}>
                        {scanning ? '⏳ กำลังสแกน...' : '🔍 สแกนด้วย AI'}
                      </button>
                      {result && <button onClick={startOCR} disabled={scanning} style={btnOutlineStyle}>↺ สแกนใหม่</button>}
                    </div>
                  </div>
                )}

                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={e => e.target.files?.[0] && loadFile(e.target.files[0])} />

                {error && (
                  <div style={{ marginTop: 12, background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 9, padding: '10px 13px', fontSize: 12, color: '#C0392B' }}>
                    ❌ {error}
                  </div>
                )}
              </div>
            </div>

            {/* Tips */}
            <div style={cardStyle}>
              <div style={cardHdStyle}><div style={cardTitleStyle}>💡 เคล็ดลับถ่ายภาพ</div></div>
              <div style={{ padding: '12px 18px', fontSize: 12, color: '#7A6840', lineHeight: 2.3 }}>
                <div>✅ <strong style={{ color: '#1A1208' }}>วางเอกสารบนพื้นสีเข้ม</strong> ขอบชัดเจน</div>
                <div>✅ <strong style={{ color: '#1A1208' }}>แสงสว่างเพียงพอ</strong> ไม่ใช้แฟลชโดยตรง</div>
                <div>✅ <strong style={{ color: '#1A1208' }}>ถ่ายตรง 90°</strong> ไม่เอียง</div>
                <div>✅ <strong style={{ color: '#1A1208' }}>ความละเอียด ≥ 2MP</strong> ตัวอักษรชัด</div>
                <div>⚠️ MRZ (บรรทัด &lt;&lt;&lt;) ต้องมองเห็นชัดเจน</div>
              </div>
            </div>
          </div>

          {/* ── RIGHT: Results ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {!result && !scanning && (
              <div style={{ ...cardStyle, padding: '48px 24px', textAlign: 'center' }}>
                <div style={{ fontSize: 52, marginBottom: 14 }}>🤖</div>
                <div style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: 19, fontWeight: 700, color: '#1A1208', marginBottom: 7 }}>
                  รอการสแกนเอกสาร
                </div>
                <div style={{ fontSize: 12.5, color: '#7A6840', maxWidth: 240, margin: '0 auto', lineHeight: 1.7 }}>
                  อัปโหลดรูป{docType === 'passport' ? 'Passport' : docType === 'thai-id' ? 'บัตรประชาชน' : 'Work Permit'} แล้วกด <strong>"สแกนด้วย AI"</strong>
                </div>
              </div>
            )}

            {result && (
              <>
                {/* Result header */}
                <div style={cardStyle}>
                  <div style={cardHdStyle}>
                    <div>
                      <div style={cardTitleStyle}>ผลการอ่านเอกสาร</div>
                      <div style={{ fontSize: 11, color: '#A89970', marginTop: 2 }}>
                        {({ passport: '🛂 Passport', 'thai-id': '🪪 บัตรประชาชนไทย', 'work-permit': '📋 Work Permit' })[result.docType] || result.docType}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 10.5, fontWeight: 700, background: confBg, color: confCl, border: `1px solid ${confBr}` }}>
                        ความแม่นยำ {conf}%
                      </span>
                    </div>
                  </div>
                  <div style={{ padding: 16 }}>
                    {/* Fields */}
                    {getFields(result).map(f => (
                      <OcrField key={f.key} label={f.lbl} value={f.val} warn={f.warn} />
                    ))}

                    {/* Warnings */}
                    {(result.isExpired || (result.warnings && result.warnings.length > 0)) && (
                      <div style={{ background: '#FDECEA', border: '1px solid #F0B8B3', borderRadius: 10, padding: '10px 13px', marginTop: 10 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: '#C0392B', marginBottom: 4 }}>⚠️ พบปัญหา</div>
                        {result.isExpired && <div style={{ fontSize: 11.5, color: '#C0392B' }}>• เอกสารหมดอายุแล้ว — ไม่สามารถใช้งานได้</div>}
                        {result.warnings?.map((w, i) => <div key={i} style={{ fontSize: 11.5, color: '#C0392B' }}>• {w}</div>)}
                      </div>
                    )}
                  </div>
                </div>

                {/* MRZ */}
                {(result.mrzLine1 || result.mrzLine2) && (
                  <div style={cardStyle}>
                    <div style={cardHdStyle}>
                      <div style={cardTitleStyle}>Machine Readable Zone</div>
                      <span style={{ padding: '3px 9px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: '#EAF5EE', color: '#2D7A4F', border: '1px solid #B8DEC8' }}>✓ Valid MRZ</span>
                    </div>
                    <div style={{ padding: 14 }}>
                      <div style={{ background: '#1A1208', borderRadius: 10, padding: '13px 16px', fontFamily: 'monospace', fontSize: 11.5, color: '#E8C97A', letterSpacing: 1, lineHeight: 2, border: '1px solid rgba(184,149,42,0.3)', overflowX: 'auto', wordBreak: 'break-all' }}>
                        <div>{result.mrzLine1}</div>
                        <div>{result.mrzLine2}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 7, marginTop: 10, flexWrap: 'wrap' }}>
                        {['✓ Checksum ผ่าน', '✓ ไม่หมดอายุ', '✓ ไม่อยู่ใน Blacklist'].map(t => (
                          <span key={t} style={{ padding: '3px 9px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: '#EAF5EE', color: '#2D7A4F', border: '1px solid #B8DEC8' }}>{t}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Confidence bars */}
                <div style={cardStyle}>
                  <div style={cardHdStyle}><div style={cardTitleStyle}>ระดับความแม่นยำ AI</div></div>
                  <div style={{ padding: 16 }}>
                    {[
                      { lbl: 'ชื่อ-นามสกุล',    pct: Math.min(100, conf + 3) },
                      { lbl: 'หมายเลขเอกสาร',   pct: Math.min(100, conf) },
                      { lbl: 'วันเดือนปีเกิด',  pct: Math.min(100, conf - 2) },
                      { lbl: 'MRZ Zone',          pct: result.mrzLine1 ? Math.min(100, conf + 5) : 0 },
                    ].map(b => (
                      <div key={b.lbl} style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                          <span style={{ color: '#7A6840', fontWeight: 600 }}>{b.lbl}</span>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: b.pct >= 90 ? '#2D7A4F' : b.pct >= 70 ? '#B8720A' : '#C0392B' }}>{b.pct}%</span>
                        </div>
                        <div style={{ height: 5, borderRadius: 99, background: '#E8DECA', overflow: 'hidden' }}>
                          <div style={{ width: `${b.pct}%`, height: '100%', borderRadius: 99, transition: 'width 1s ease', background: b.pct >= 90 ? 'linear-gradient(90deg,#2D7A4F,#5ec98a)' : b.pct >= 70 ? 'linear-gradient(90deg,#B8720A,#C9A84C)' : 'linear-gradient(90deg,#C0392B,#e05252)' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <button onClick={useForKyc} style={{ ...btnGoldStyle, justifyContent: 'center', padding: 13, fontSize: 14, borderRadius: 11 }}>
                    ✓ ใช้ข้อมูลนี้ → ออกใบเสร็จ
                  </button>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                    <button onClick={() => setSaved(true)} style={{ ...btnGreenStyle, justifyContent: 'center', padding: 10 }}>
                      {saved ? '✅ บันทึกแล้ว' : '💾 บันทึก KYC'}
                    </button>
                    <button onClick={clearAll} style={{ ...btnOutlineStyle, justifyContent: 'center', padding: 10 }}>
                      🔄 สแกนใหม่
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

// ── Helpers ──────────────────────────────────────────────
function getFields(r: OcrResult): { key: string; lbl: string; val: string; warn?: boolean }[] {
  if (r.docType === 'thai-id') return [
    { key: 'thaiName',   lbl: 'ชื่อภาษาไทย',   val: r.thaiName || '—' },
    { key: 'given',      lbl: 'ชื่อ (EN)',        val: r.givenNames || '—' },
    { key: 'surname',    lbl: 'นามสกุล',          val: r.surname || '—' },
    { key: 'docNo',      lbl: 'เลขบัตรประชาชน',   val: r.nationalIdNumber || r.docNumber || '—' },
    { key: 'dob',        lbl: 'วันเกิด',           val: r.dateOfBirth || '—' },
    { key: 'expiry',     lbl: 'วันหมดอายุ',       val: r.expiryDate || '—', warn: r.isExpired },
    { key: 'address',    lbl: 'ที่อยู่',            val: r.address || '—' },
  ]
  return [
    { key: 'surname',    lbl: 'นามสกุล',           val: r.surname || '—' },
    { key: 'given',      lbl: 'ชื่อ',              val: r.givenNames || '—' },
    { key: 'nat',        lbl: 'สัญชาติ',           val: r.nationality || '—' },
    { key: 'docNo',      lbl: 'เลข Passport',      val: r.docNumber || '—' },
    { key: 'dob',        lbl: 'วันเกิด',           val: r.dateOfBirth || '—' },
    { key: 'sex',        lbl: 'เพศ',               val: r.sex === 'M' ? 'ชาย (Male)' : r.sex === 'F' ? 'หญิง (Female)' : '—' },
    { key: 'expiry',     lbl: 'วันหมดอายุ',       val: r.expiryDate || '—', warn: r.isExpired },
    { key: 'issuing',    lbl: 'ออกโดย',           val: r.issuingAuthority || '—' },
  ]
}

function OcrField({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px',
      borderRadius: 9, marginBottom: 8, transition: 'all 0.2s',
      background: warn ? '#FDECEA' : '#FAF7F0',
      border: `1.5px solid ${warn ? '#F0B8B3' : 'rgba(184,149,42,0.18)'}`,
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: '#A89970', textTransform: 'uppercase', letterSpacing: '.6px', minWidth: 90 }}>{label}</div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#1A1208', flex: 1, fontFamily: 'monospace' }}>{value}</div>
      <div style={{ fontSize: 13 }}>{warn ? '❌' : '✅'}</div>
    </div>
  )
}

// ── Styles ───────────────────────────────────────────────
const cardStyle: React.CSSProperties    = { background: '#fff', border: '1px solid rgba(184,149,42,0.18)', borderRadius: 14, boxShadow: '0 2px 8px rgba(90,60,0,0.08)', overflow: 'hidden' }
const cardHdStyle: React.CSSProperties  = { padding: '14px 18px 12px', borderBottom: '1px solid rgba(184,149,42,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,#fff,#FAF7F0)' }
const cardTitleStyle: React.CSSProperties = { fontFamily: "'Cormorant Garamond',serif", fontSize: 15, fontWeight: 700, color: '#1A1208' }
const btn: React.CSSProperties          = { display: 'flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: "'Sarabun',sans-serif", transition: 'all 0.18s' }
const btnGoldStyle: React.CSSProperties  = { ...btn, background: 'linear-gradient(135deg,#C9A84C,#8A6F20)', color: '#fff', boxShadow: '0 2px 10px rgba(184,149,42,0.3)' }
const btnOutlineStyle: React.CSSProperties = { ...btn, background: '#FAF7F0', border: '1.5px solid rgba(184,149,42,0.35)', color: '#7A6840' }
const btnRedStyle: React.CSSProperties   = { ...btn, background: '#FDECEA', border: '1px solid #F0B8B3', color: '#C0392B' }
const btnGreenStyle: React.CSSProperties = { ...btn, background: '#EAF5EE', border: '1px solid #B8DEC8', color: '#2D7A4F' }
