// src/app/api/reports/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import * as XLSX from 'xlsx'
import { startOfDay, endOfDay, format } from 'date-fns'
import { th } from 'date-fns/locale'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const reportType = searchParams.get('type') || 'daily'
  const exportFmt  = searchParams.get('format') || 'json'
  const branchCode = searchParams.get('branch')
  const dateFrom   = searchParams.get('from') || new Date().toISOString().slice(0, 10)
  const dateTo     = searchParams.get('to')   || new Date().toISOString().slice(0, 10)

  const from = startOfDay(new Date(dateFrom))
  const to   = endOfDay(new Date(dateTo))

  let branchFilter: any = {}
  if (session.role === 'STAFF') {
    branchFilter = { branchId: session.branchId }
  } else if (branchCode && branchCode !== 'all') {
    const b = await prisma.branch.findUnique({ where: { code: branchCode } })
    if (b) branchFilter = { branchId: b.id }
  }

  const transactions = await prisma.transaction.findMany({
    where: { ...branchFilter, createdAt: { gte: from, lte: to } },
    include: {
      currency: { select: { code: true, flag: true, name: true } },
      branch:   { select: { code: true, name: true } },
      staff:    { select: { nick: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  const rows = transactions.map(tx => ({
    'เลขที่': tx.refNo,
    'วันที่':  format(tx.createdAt, 'dd/MM/yyyy HH:mm', { locale: th }),
    'สาขา':   tx.branch.code,
    'ประเภท': tx.type,
    'สกุลเงิน': tx.currency.code,
    'จำนวน':   parseFloat(tx.foreignAmount.toString()),
    'อัตรา':   parseFloat(tx.rate.toString()),
    'THB':     parseFloat(tx.thbAmount.toString()),
    'ลูกค้า': tx.customerName,
    'เลขเอกสาร': tx.docNumber,
    'Remark':   tx.remark,
    'พนักงาน':  tx.staff.nick,
    'KYC':      tx.kycRequired ? 'YES' : 'NO',
    'สถานะ':   tx.status,
  }))

  if (exportFmt === 'excel') {
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.json_to_sheet(rows)

    // Style header row
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
    for (let C = range.s.c; C <= range.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: 0, c: C })
      if (!ws[addr]) continue
      ws[addr].s = {
        font: { bold: true, color: { rgb: '1A1208' } },
        fill: { fgColor: { rgb: 'F5E9C6' } },
      }
    }

    // Auto column widths
    ws['!cols'] = rows.length > 0
      ? Object.keys(rows[0]).map(k => ({ wch: Math.max(k.length, 12) }))
      : []

    XLSX.utils.book_append_sheet(wb, ws, 'รายการ')

    // Summary sheet
    const buyTotal  = rows.filter(r => r['ประเภท'] === 'BUY').reduce((s, r) => s + r['THB'], 0)
    const sellTotal = rows.filter(r => r['ประเภท'] === 'SELL').reduce((s, r) => s + r['THB'], 0)
    const summary = [
      { 'รายการ': 'ช่วงเวลา', 'ค่า': `${dateFrom} ถึง ${dateTo}` },
      { 'รายการ': 'จำนวนรายการทั้งหมด', 'ค่า': rows.length },
      { 'รายการ': 'รายการ BUY', 'ค่า': rows.filter(r => r['ประเภท'] === 'BUY').length },
      { 'รายการ': 'รายการ SELL', 'ค่า': rows.filter(r => r['ประเภท'] === 'SELL').length },
      { 'รายการ': 'ยอด BUY (THB)', 'ค่า': buyTotal },
      { 'รายการ': 'ยอด SELL (THB)', 'ค่า': sellTotal },
      { 'รายการ': 'ยอดรวม (THB)', 'ค่า': buyTotal + sellTotal },
    ]
    const ws2 = XLSX.utils.json_to_sheet(summary)
    XLSX.utils.book_append_sheet(wb, ws2, 'สรุป')

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    return new NextResponse(buf, {
      headers: {
        'Content-Type':        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="TT_Report_${dateFrom}_${dateTo}.xlsx"`,
      },
    })
  }

  // JSON response
  const summary = {
    total:     rows.length,
    buyCount:  rows.filter(r => r['ประเภท'] === 'BUY').length,
    sellCount: rows.filter(r => r['ประเภท'] === 'SELL').length,
    buySum:    rows.filter(r => r['ประเภท'] === 'BUY').reduce((s, r) => s + r['THB'], 0),
    sellSum:   rows.filter(r => r['ประเภท'] === 'SELL').reduce((s, r) => s + r['THB'], 0),
  }

  return NextResponse.json({ rows, summary, from: dateFrom, to: dateTo })
}
