// src/app/api/transactions/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { notifyKycRequired } from '@/lib/notify'
import { z } from 'zod'

const txSchema = z.object({
  type: z.enum(['BUY', 'SELL']),
  currencyCode: z.string(),
  branchCode: z.string().optional(),
  foreignAmount: z.number().positive(),
  rate: z.number().positive(),
  thbAmount: z.number().positive(),
  customerName: z.string().default(''),
  customerNat: z.string().default(''),
  docType: z.string().default('passport'),
  docNumber: z.string().default(''),
  docExpiry: z.string().optional(),
  remark: z.string().default('TOURISM'),
  notes: z.string().default(''),
})

// ── GET /api/transactions ─────────────────────────────────
export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page  = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const branchCode = searchParams.get('branch')
  const curCode    = searchParams.get('currency')
  const type       = searchParams.get('type')
  const dateFrom   = searchParams.get('from')
  const dateTo     = searchParams.get('to')

  const where: any = {}

  // Staff can only see their branch; Admin/Manager see all
  if (session.role === 'STAFF') {
    where.branchId = session.branchId
  } else if (branchCode) {
    const b = await prisma.branch.findUnique({ where: { code: branchCode } })
    if (b) where.branchId = b.id
  }

  if (curCode) {
    const c = await prisma.currency.findUnique({ where: { code: curCode } })
    if (c) where.currencyId = c.id
  }
  if (type) where.type = type
  if (dateFrom || dateTo) {
    where.createdAt = {}
    if (dateFrom) where.createdAt.gte = new Date(dateFrom)
    if (dateTo)   where.createdAt.lte = new Date(dateTo + 'T23:59:59')
  }

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        currency: { select: { code: true, flag: true, name: true } },
        branch:   { select: { code: true, name: true } },
        staff:    { select: { nick: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ])

  return NextResponse.json({ transactions, total, page, pages: Math.ceil(total / limit) })
}

// ── POST /api/transactions ────────────────────────────────
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body  = await req.json()
    const data  = txSchema.parse(body)

    const [currency, branch, staff] = await Promise.all([
      prisma.currency.findUnique({ where: { code: data.currencyCode } }),
      prisma.branch.findUnique({ where: { code: data.branchCode || session.branchCode } }),
      prisma.staff.findUnique({ where: { id: session.sub } }),
    ])

    if (!currency || !branch || !staff) {
      return NextResponse.json({ error: 'ข้อมูลสาขา/สกุลเงินไม่ถูกต้อง' }, { status: 400 })
    }

    const kycRequired = data.thbAmount >= 450000
    const refNo = 'TT' + Date.now().toString().slice(-8)

    const tx = await prisma.transaction.create({
      data: {
        refNo,
        type:          data.type as any,
        currencyId:    currency.id,
        branchId:      branch.id,
        staffId:       staff.id,
        foreignAmount: data.foreignAmount,
        rate:          data.rate,
        thbAmount:     data.thbAmount,
        customerName:  data.customerName,
        customerNat:   data.customerNat,
        docType:       data.docType,
        docNumber:     data.docNumber,
        docExpiry:     data.docExpiry ? new Date(data.docExpiry) : undefined,
        remark:        data.remark,
        notes:         data.notes,
        kycRequired,
        status:        'COMPLETED',
      },
      include: {
        currency: true, branch: true, staff: true,
      }
    })

    // Create receipt record
    await prisma.receipt.create({
      data: { refNo, transactionId: tx.id }
    })

    // Audit log
    await prisma.auditLog.create({
      data: {
        staffId: staff.id,
        action: 'CREATE_TRANSACTION',
        entity: 'Transaction',
        entityId: tx.id,
        newValue: { refNo, type: data.type, amount: data.thbAmount },
      }
    })

    // KYC alert via LINE
    if (kycRequired) {
      notifyKycRequired({
        refNo, branch: branch.code, amount: data.thbAmount,
        currency: currency.code, customerName: data.customerName,
        staffNick: staff.nick,
      }).catch(console.error)
    }

    return NextResponse.json({ transaction: tx, refNo }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง', details: err.errors }, { status: 400 })
    }
    console.error('Transaction error:', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด' }, { status: 500 })
  }
}
