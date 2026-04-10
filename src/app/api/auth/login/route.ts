// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signToken, setSessionCookie } from '@/lib/auth'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const loginSchema = z.object({
  nick: z.string().min(1).max(20),
  password: z.string().min(1).max(100),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { nick, password } = loginSchema.parse(body)

    const staff = await prisma.staff.findUnique({
      where: { nick: nick.toUpperCase() },
      include: { branch: true },
    })

    if (!staff || !staff.isActive) {
      return NextResponse.json({ error: 'ไม่พบ Employee ID หรือบัญชีถูกปิดใช้งาน' }, { status: 401 })
    }

    const isValid = await bcrypt.compare(password, staff.passwordHash)
    if (!isValid) {
      return NextResponse.json({ error: 'รหัสผ่านไม่ถูกต้อง' }, { status: 401 })
    }

    // Update last login
    await prisma.staff.update({
      where: { id: staff.id },
      data: { lastLogin: new Date() },
    })

    const token = await signToken({
      sub: staff.id,
      nick: staff.nick,
      role: staff.role,
      branchId: staff.branchId,
      branchCode: staff.branch.code,
    })

    const res = NextResponse.json({
      user: {
        id: staff.id, nick: staff.nick, name: staff.name,
        role: staff.role, branchCode: staff.branch.code,
        branchName: staff.branch.name,
      },
    })

    res.cookies.set(setSessionCookie(token))
    return res
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 })
    }
    console.error('Login error:', err)
    return NextResponse.json({ error: 'เกิดข้อผิดพลาด กรุณาลองใหม่' }, { status: 500 })
  }
}
