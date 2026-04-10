// src/hooks/useAuth.ts
'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'

interface AuthStore {
  user: User | null
  setUser: (u: User | null) => void
  logout: () => Promise<void>
  isAdmin: () => boolean
  isManager: () => boolean
}

// Simple zustand store - no SSR issues
let _store: AuthStore | null = null

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export function useAuth() {
  const [user, setUserState] = useState<User | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Fetch current user from /api/auth/me on mount
    fetch('/api/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.user) setUserState(data.user) })
      .catch(() => {})
  }, [])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUserState(null)
    router.push('/login')
  }

  return {
    user,
    setUser: setUserState,
    logout,
    isAdmin:   () => user?.role === 'ADMIN',
    isManager: () => user?.role === 'ADMIN' || user?.role === 'MANAGER',
    isStaff:   () => user?.role === 'STAFF',
  }
}
