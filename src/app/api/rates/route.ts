// src/app/api/rates/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { z } from 'zod'

// ── GET /api/rates — ดึงอัตราล่าสุดทุกสกุล ───────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const branchCode = searchParams.get('branch')

  // Get latest rate per currency (subquery via groupBy workaround)
  const currencies = await prisma.currency.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  })

  const rates = await Promise.all(
    currencies.map(async (cur) => {
      const latest = await prisma.rate.findFirst({
        where: {
          currencyId: cur.id,
          ...(branchCode
            ? { branch: { code: branchCode } }
            : { branchId: null }),
        },
        orderBy: { effectiveAt: 'desc' },
      })
      return {
        id:       cur.id,
        code:     cur.code,
        flag:     cur.flag,
        name:     cur.name,
        group:    cur.group,
        tier:     cur.tier,
        parent:   cur.parent,
        buyRate:  latest ? parseFloat(latest.buyRate.toString()) : 0,
        sellRate: latest ? parseFloat(latest.sellRate.toString()) : 0,
        botRef:   latest?.botRef ? parseFloat(latest.botRef.toString()) : null,
        updatedAt: latest?.effectiveAt,
      }
    })
  )

  return NextResponse.json({ rates })
}

// ── POST /api/rates — อัปเดตอัตรา (Admin เท่านั้น) ───────
const updateSchema = z.object({
  updates: z.array(z.object({
    code:     z.string(),
    buyRate:  z.number().positive(),
    sellRate: z.number().positive(),
    botRef:   z.number().optional(),
  })),
  branchCode: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role === 'STAFF') return NextResponse.json({ error: 'Permission denied' }, { status: 403 })

  try {
    const { updates, branchCode } = updateSchema.parse(await req.json())

    let branchId: string | null = null
    if (branchCode) {
      const branch = await prisma.branch.findUnique({ where: { code: branchCode } })
      branchId = branch?.id || null
    }

    const staff = await prisma.staff.findUnique({ where: { id: session.sub } })
    const created: any[] = []

    for (const u of updates) {
      const currency = await prisma.currency.findUnique({ where: { code: u.code } })
      if (!currency) continue

      const rate = await prisma.rate.create({
        data: {
          currencyId:  currency.id,
          branchId,
          buyRate:     u.buyRate,
          sellRate:    u.sellRate,
          botRef:      u.botRef,
          createdBy:   staff?.nick || session.nick,
          effectiveAt: new Date(),
        },
      })
      created.push(rate)
    }

    // Audit
    await prisma.auditLog.create({
      data: {
        staffId: session.sub,
        action:  'UPDATE_RATES',
        entity:  'Rate',
        newValue: { count: updates.length, updatedBy: session.nick },
      }
    })

    return NextResponse.json({ updated: created.length })
  } catch (err) {
    console.error('Rate update error:', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด' }, { status: 500 })
  }
}
