# T.T. Currency Exchange — Enterprise System

ระบบจัดการแลกเปลี่ยนเงินตราต่างประเทศ T.T. Currency Exchange  
**Stack:** Next.js 14 · PostgreSQL · Prisma · JWT · Vercel

---

## 🏗️ โครงสร้างระบบ

```
tt-currency-exchange/
├── src/
│   ├── app/
│   │   ├── api/             ← REST API (server-side)
│   │   │   ├── auth/        ← Login / Logout / Me
│   │   │   ├── transactions/← CRUD + KYC check + LINE notify
│   │   │   ├── rates/       ← Real-time rates
│   │   │   ├── reports/     ← Excel export
│   │   │   ├── ocr/         ← Claude Vision (server-side secure)
│   │   │   ├── staff/       ← CRUD (Admin)
│   │   │   └── dashboard/   ← Stats
│   │   ├── login/           ← Login page
│   │   ├── dashboard/       ← Dashboard
│   │   ├── transaction/     ← ทำรายการ
│   │   ├── rates/           ← อัตราแลกเปลี่ยน
│   │   ├── history/         ← ประวัติ
│   │   ├── kyc/             ← KYC
│   │   ├── ocr/             ← OCR สแกนเอกสาร
│   │   ├── receipt/         ← ใบเสร็จ
│   │   ├── reports/         ← รายงาน
│   │   ├── staff/           ← พนักงาน (Admin)
│   │   └── settings/        ← ตั้งค่า (Admin)
│   ├── components/
│   │   └── layout/AppLayout ← Sidebar + Topbar
│   ├── lib/
│   │   ├── prisma.ts        ← DB client
│   │   ├── auth.ts          ← JWT utilities
│   │   └── notify.ts        ← LINE + Email
│   ├── middleware.ts         ← Route protection
│   └── types/               ← TypeScript types
├── prisma/
│   ├── schema.prisma         ← Database schema
│   └── seed.ts              ← Initial data
└── .env.example             ← Environment template
```

---

## ⚡ Deploy ใน 5 ขั้นตอน

### ขั้นที่ 1: สร้าง Database (ฟรี — Neon)

1. ไปที่ **[neon.tech](https://neon.tech)** → Sign up ฟรี
2. Create new project → ตั้งชื่อ `ttcurrency`
3. Copy **Connection String** (รูปแบบ `postgresql://...`)

### ขั้นที่ 2: ตั้งค่า Environment

```bash
cp .env.example .env.local
```

แก้ไขค่าใน `.env.local`:
```env
DATABASE_URL="postgresql://USER:PASS@HOST/ttcurrency?sslmode=require"
JWT_SECRET="สร้างด้วย: openssl rand -base64 32"
ANTHROPIC_API_KEY="sk-ant-..."   # สำหรับ OCR (ถ้ามี)
SMTP_USER="your@gmail.com"
SMTP_PASS="app-password"         # Gmail App Password
LINE_NOTIFY_TOKEN="..."          # notify-bot.line.me
```

### ขั้นที่ 3: Install และ Setup

```bash
npm install
npm run db:push      # สร้าง tables ใน PostgreSQL
npm run db:seed      # ใส่ข้อมูลเริ่มต้น (สาขา + พนักงาน + สกุลเงิน)
npm run dev          # ทดสอบ local ที่ http://localhost:3000
```

### ขั้นที่ 4: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tt-currency.git
git push -u origin main
```

### ขั้นที่ 5: Deploy บน Vercel

1. ไปที่ **[vercel.com](https://vercel.com)** → Import from GitHub
2. เลือก repo `tt-currency`
3. เพิ่ม Environment Variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `ANTHROPIC_API_KEY` (optional)
   - `SMTP_USER`, `SMTP_PASS`, `SMTP_HOST`, `SMTP_PORT`
   - `LINE_NOTIFY_TOKEN`
4. กด **Deploy** → รอ ~2 นาที

**✅ เสร็จ! ระบบจะอยู่ที่ `https://your-app.vercel.app`**

---

## 🔐 บัญชีเริ่มต้น

| Employee ID | รหัสผ่าน   | Role    | สิทธิ์                    |
|-------------|-----------|---------|--------------------------|
| `ADMIN`     | `admin1234` | Admin   | ทุกอย่าง + จัดการระบบ     |
| `TU`        | `tu`        | Manager | ดูและทำรายการ + รายงาน    |
| `JANE`      | `jane`      | Staff   | ทำรายการ + ประวัติ + KYC  |

---

## 🌐 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/login` | Login | Public |
| POST | `/api/auth/logout` | Logout | Auth |
| GET  | `/api/auth/me` | Current user | Auth |
| GET  | `/api/dashboard` | Stats | Auth |
| GET  | `/api/transactions` | List transactions | Auth |
| POST | `/api/transactions` | Create transaction | Auth |
| GET  | `/api/rates` | Current rates | Auth |
| POST | `/api/rates` | Update rates | Manager+ |
| GET  | `/api/reports?format=excel` | Export Excel | Manager+ |
| POST | `/api/ocr` | OCR scan | Auth |
| GET  | `/api/staff` | List staff | Auth |
| POST | `/api/staff` | Create staff | Admin |

---

## 📦 Features ที่รวมอยู่

- ✅ **Auth จริง** — bcrypt + JWT + HttpOnly cookie
- ✅ **Role-based access** — Admin / Manager / Staff
- ✅ **26 สาขา** — ข้อมูลจริงทั้งหมด
- ✅ **70+ พนักงาน** — พร้อม seed
- ✅ **40 สกุลเงิน** — พร้อม initial rates
- ✅ **Transaction CRUD** — บันทึก PostgreSQL จริง
- ✅ **KYC check** — Alert อัตโนมัติ ≥฿450,000
- ✅ **LINE Notify** — แจ้งเตือนทันที
- ✅ **Email** — ใบเสร็จทาง Gmail
- ✅ **Excel Export** — xlsx จริง
- ✅ **OCR** — Claude Vision API (server-side secure)
- ✅ **Audit Log** — บันทึกทุก action
- ✅ **Middleware** — Route protection

---

## 🔧 Production Tips

**Rate limiting** (เพิ่มใน middleware):
```bash
npm install @upstash/ratelimit @upstash/redis
```

**Database backup** (Neon มี auto-backup):
```bash
pg_dump $DATABASE_URL > backup.sql
```

**Environment Variables บน Vercel:**  
Settings → Environment Variables → เพิ่มทีละตัว

---

## 📞 Support

ระบบสร้างสำหรับ T.T. Currency Exchange โดยเฉพาะ  
ปฏิบัติตามข้อกำหนด ธปท. ประกาศ 16/2566 · AML/KYC Compliant
