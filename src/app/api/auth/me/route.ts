// src/app/api/auth/me/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const staff = await prisma.staff.findUnique({
    where: { id: session.sub },
    include: { branch: { select: { code: true, name: true } } },
  })
  if (!staff) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({
    user: {
      id: staff.id, nick: staff.nick, name: staff.name,
      role: staff.role, branchCode: staff.branch.code,
      branchName: staff.branch.name,
    }
  })
}
