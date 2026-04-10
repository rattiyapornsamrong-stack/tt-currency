// src/app/api/dashboard/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const todayStart = startOfDay(new Date())
  const todayEnd   = endOfDay(new Date())

  const branchFilter = session.role === 'STAFF'
    ? { branchId: session.branchId }
    : {}

  const [
    txToday, txBuy, txSell, kycPending,
    branchCount, branchOnline,
    recentTx, topCurrencies,
  ] = await Promise.all([
    // Total transactions today
    prisma.transaction.count({
      where: { ...branchFilter, createdAt: { gte: todayStart, lte: todayEnd } }
    }),
    // BUY sum today
    prisma.transaction.aggregate({
      where: { ...branchFilter, type: 'BUY', status: 'COMPLETED', createdAt: { gte: todayStart, lte: todayEnd } },
      _sum: { thbAmount: true },
    }),
    // SELL sum today
    prisma.transaction.aggregate({
      where: { ...branchFilter, type: 'SELL', status: 'COMPLETED', createdAt: { gte: todayStart, lte: todayEnd } },
      _sum: { thbAmount: true },
    }),
    // KYC pending
    prisma.transaction.count({
      where: { ...branchFilter, kycRequired: true, kycCompleted: false }
    }),
    // Branch counts
    prisma.branch.count(),
    prisma.branch.count({ where: { status: 'ONLINE' } }),
    // Recent 8 transactions
    prisma.transaction.findMany({
      where: branchFilter,
      include: {
        currency: { select: { code: true, flag: true } },
        branch:   { select: { code: true } },
        staff:    { select: { nick: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    // Top currencies by volume today
    prisma.transaction.groupBy({
      by: ['currencyId'],
      where: { ...branchFilter, createdAt: { gte: todayStart, lte: todayEnd } },
      _sum: { thbAmount: true },
      _count: true,
      orderBy: { _sum: { thbAmount: 'desc' } },
      take: 5,
    }),
  ])

  const buySum  = parseFloat(txBuy._sum.thbAmount?.toString()   || '0')
  const sellSum = parseFloat(txSell._sum.thbAmount?.toString()  || '0')

  return NextResponse.json({
    stats: {
      txToday, buySum, sellSum, total: buySum + sellSum,
      kycPending, branchCount, branchOnline,
    },
    recentTx: recentTx.map(tx => ({
      ...tx,
      thbAmount:     parseFloat(tx.thbAmount.toString()),
      foreignAmount: parseFloat(tx.foreignAmount.toString()),
      rate:          parseFloat(tx.rate.toString()),
    })),
  })
}
