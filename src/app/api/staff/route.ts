// src/app/api/staff/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSessionFromRequest } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const staff = await prisma.staff.findMany({
    include: { branch: { select: { code: true, name: true } } },
    orderBy: [{ role: 'asc' }, { nick: 'asc' }],
  })

  return NextResponse.json({
    staff: staff.map(s => ({
      id: s.id, nick: s.nick, name: s.name, email: s.email,
      role: s.role, branchCode: s.branch.code, branchName: s.branch.name,
      isActive: s.isActive, lastLogin: s.lastLogin, createdAt: s.createdAt,
    }))
  })
}

const createSchema = z.object({
  nick:       z.string().min(1).max(20).toUpperCase(),
  name:       z.string().default(''),
  email:      z.string().email(),
  password:   z.string().min(4),
  role:       z.enum(['ADMIN', 'MANAGER', 'STAFF']),
  branchCode: z.string(),
})

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin เท่านั้น' }, { status: 403 })
  }

  try {
    const data = createSchema.parse(await req.json())
    const branch = await prisma.branch.findUnique({ where: { code: data.branchCode } })
    if (!branch) return NextResponse.json({ error: 'ไม่พบสาขา' }, { status: 400 })

    const hash = await bcrypt.hash(data.password, 12)
    const staff = await prisma.staff.create({
      data: {
        nick: data.nick, name: data.name, email: data.email,
        passwordHash: hash, role: data.role as any, branchId: branch.id,
      },
      include: { branch: true },
    })

    await prisma.auditLog.create({
      data: { staffId: session.sub, action: 'CREATE_STAFF', entity: 'Staff', entityId: staff.id, newValue: { nick: staff.nick, role: staff.role } }
    })

    return NextResponse.json({ id: staff.id, nick: staff.nick }, { status: 201 })
  } catch (err: any) {
    if (err?.code === 'P2002') return NextResponse.json({ error: 'ชื่อเล่นหรืออีเมลซ้ำ' }, { status: 409 })
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
