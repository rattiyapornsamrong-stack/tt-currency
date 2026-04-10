// src/lib/notify.ts
import nodemailer from 'nodemailer'

// ── LINE Notify ────────────────────────────────────────────
export async function sendLineNotify(message: string): Promise<boolean> {
  const token = process.env.LINE_NOTIFY_TOKEN
  if (!token) return false

  try {
    const resp = await fetch('https://notify-api.line.me/api/notify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ message }),
    })
    return resp.ok
  } catch (e) {
    console.error('LINE Notify error:', e)
    return false
  }
}

// ── Email (Nodemailer) ────────────────────────────────────
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!process.env.SMTP_USER) return false
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'T.T. Currency <noreply@ttcurrency.com>',
      to,
      subject,
      html,
    })
    return true
  } catch (e) {
    console.error('Email error:', e)
    return false
  }
}

// ── KYC Alert ─────────────────────────────────────────────
export async function notifyKycRequired(params: {
  refNo: string
  branch: string
  amount: number
  currency: string
  customerName: string
  staffNick: string
}) {
  const { refNo, branch, amount, currency, customerName, staffNick } = params
  const amtFmt = amount.toLocaleString('th-TH', { style: 'currency', currency: 'THB' })

  const lineMsg = `
⚠️ KYC ต้องดำเนินการด่วน
━━━━━━━━━━━━━━━━━━━━
🧾 เลขที่: ${refNo}
🏬 สาขา: ${branch}
💰 ยอด: ${amtFmt}
💱 สกุล: ${currency}
👤 ลูกค้า: ${customerName}
👨‍💼 พนักงาน: ${staffNick}
━━━━━━━━━━━━━━━━━━━━
กรุณาดำเนินการ KYC ตาม ธปท. ประกาศ 16/2566`

  await sendLineNotify(lineMsg)
}

// ── Receipt Email ─────────────────────────────────────────
export async function sendReceiptEmail(to: string, receiptHtml: string, refNo: string) {
  return sendEmail(
    to,
    `ใบเสร็จรับเงิน T.T. Currency Exchange เลขที่ ${refNo}`,
    `<div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <div style="background:#1a1208;padding:20px;text-align:center">
        <h1 style="color:#e8c97a;font-size:22px;margin:0">T.T. Currency Exchange</h1>
        <p style="color:rgba(255,255,255,0.5);font-size:12px;margin:5px 0">ใบเสร็จรับเงิน · Receipt</p>
      </div>
      ${receiptHtml}
      <div style="background:#faf7f0;padding:16px;text-align:center;font-size:11px;color:#7a6840">
        © T.T. Currency Exchange Co., Ltd. · ธนาคารแห่งประเทศไทย Compliant
      </div>
    </div>`
  )
}
