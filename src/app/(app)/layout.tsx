// src/app/(app)/layout.tsx
'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '@/store/auth.store'
import type { AuthUser } from '@/types/auth'
import { authApi } from '@/lib/api/auth'
import { loginPath } from '@/lib/login-redirect'
import { PublicEvents } from '@/components/events/PublicEvents'

/** Rutas que un visitante sin sesión puede ver: /eventos y /eventos/[eventId]. */
const PUBLIC_EVENTS_ROUTE = /^\/eventos(?:\/([^/]+))?\/?$/

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const publicRoute = PUBLIC_EVENTS_ROUTE.exec(pathname)
  const isPublic = !!publicRoute

  const accessToken = useAuthStore((s) => s.accessToken)
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const clear = useAuthStore((s) => s.clear)

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted && !accessToken && !isPublic) {
      router.replace(loginPath(pathname))
    }
  }, [mounted, accessToken, isPublic, pathname, router])

  const { data: meData, isError } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.getMe,
    enabled: mounted && !!accessToken && !user,
    retry: false, 
    staleTime: Infinity, 
  })

  useEffect(() => {
    if (meData) {
      setUser({
        userId: meData.userId,
        email: meData.email,
        username: meData.username,
        displayName: meData.username,
        emailVerified: meData.emailVerified,
        role: meData.user_roles?.find((r) => r.role !== 'ADMIN')?.role as AuthUser['role'] ?? null,
        isAdmin: meData.user_roles?.some((r) => r.role === 'ADMIN') ?? false,
      })
    }
  }, [meData, setUser])

  useEffect(() => {
    if (isError) {
      clear()
      router.replace('/login')
    }
  }, [isError, clear, router])

  if (!mounted) return null

  if (!accessToken) return publicRoute ? <PublicEvents eventId={publicRoute[1]} /> : null

  if (!user) return <div>Cargando...</div>

  return <>{children}</>
}