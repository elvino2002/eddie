'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { clearToken } from '@/lib/api'

export type StoredUser = { id: string; email: string; username: string; created_at: string }

function getTokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.exp ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function useAuth(redirectOnFail = true) {
  const router = useRouter()
  const [user, setUser] = useState<StoredUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('eddie_token')
    if (!token) {
      if (redirectOnFail) router.replace('/login')
      setReady(true)
      return
    }

    const expiry = getTokenExpiry(token)
    if (expiry && Date.now() > expiry) {
      clearToken()
      if (redirectOnFail) router.replace('/login')
      setReady(true)
      return
    }

    const stored = localStorage.getItem('eddie_user')
    if (stored) {
      try { setUser(JSON.parse(stored)) } catch {}
    }
    setReady(true)
  }, [])

  function refreshUser(u: StoredUser) {
    setUser(u)
    localStorage.setItem('eddie_user', JSON.stringify(u))
  }

  return { user, ready, refreshUser }
}
