// src/app/api/ocr/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const formData  = await req.formData()
    const file      = formData.get('file') as File | null
    const docType   = (formData.get('docType') as string) || 'passport'

    if (!file) return NextResponse.json({ error: 'ไม่พบไฟล์รูปภาพ' }, { status: 400 })

    const bytes   = await file.arrayBuffer()
    const base64  = Buffer.from(bytes).toString('base64')
    const mime    = file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(mime)) {
      return NextResponse.json({ error: 'รองรับเฉพาะ JPG, PNG, GIF, WEBP' }, { status: 400 })
    }

    const docLabel = {
      'passport':    'international passport (biodata page)',
      'thai-id':     'Thai national ID card (บัตรประชาชนไทย)',
      'work-permit': 'Thai work permit (ใบอนุญาตทำงาน)',
    }[docType] || docType

    const prompt = `You are an expert OCR system for a Thai currency exchange (money changer) compliant with Bank of Thailand regulations.

Extract ALL information from this ${docLabel} image.

Return ONLY a valid JSON object with these exact fields (empty string if not found):
{
  "docType": "${docType}",
  "surname": "",
  "givenNames": "",
  "thaiName": "",
  "nationality": "",
  "nationalityCode": "",
  "docNumber": "",
  "nationalIdNumber": "",
  "dateOfBirth": "DD MMM YYYY",
  "expiryDate": "DD MMM YYYY",
  "issueDate": "DD MMM YYYY",
  "sex": "M or F",
  "placeOfBirth": "",
  "issuingAuthority": "",
  "mrzLine1": "",
  "mrzLine2": "",
  "address": "",
  "laserCode": "",
  "confidence": 0,
  "warnings": [],
  "isExpired": false,
  "isReadable": true
}

Rules:
- dateOfBirth/expiryDate/issueDate: format as "DD MMM YYYY" e.g. "15 MAR 1990"
- confidence: 0-100 based on image quality
- warnings: array of strings for any issues found
- isExpired: true if expiry date is before today (2025)
- Return ONLY JSON, no markdown, no explanation`

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mime, data: base64 } },
          { type: 'text', text: prompt },
        ],
      }],
    })

    const raw = message.content
      .filter(b => b.type === 'text')
      .map(b => (b as any).text)
      .join('')

    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON in response')

    const result = JSON.parse(jsonMatch[0])
    return NextResponse.json({ ok: true, data: result })

  } catch (err: any) {
    console.error('OCR error:', err)
    if (err?.status === 401) return NextResponse.json({ error: 'Anthropic API Key ไม่ถูกต้อง' }, { status: 500 })
    return NextResponse.json({ error: err.message || 'OCR ล้มเหลว' }, { status: 500 })
  }
}
