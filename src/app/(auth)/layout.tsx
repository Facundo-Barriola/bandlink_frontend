// src/app/(auth)/layout.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth.store'
import { postLoginPath } from '@/lib/login-redirect'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const accessToken = useAuthStore((s) => s.accessToken)

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (mounted && accessToken) {
      router.replace(postLoginPath())
    }
  }, [mounted, accessToken, router])

  if (!mounted) return null

  if (accessToken) return null

  return <>{children}</>
}