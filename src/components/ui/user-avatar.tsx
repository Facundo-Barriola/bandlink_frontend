'use client'

import { useState } from 'react'
import { useAvatarStore } from '@/store/avatar.store'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'
const BRAND = '#65558F'

export function avatarInitials(name: string, letters = 2) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, letters)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '?'
  )
}

/**
 * Círculo de usuario: muestra su foto de perfil si tiene, si no la inicial.
 * La foto sale de GET /users/:userId/avatar (o de `src` si ya se conoce la URL).
 */
export function UserAvatar({
  userId,
  name,
  size = 40,
  src,
  color = BRAND,
  letters = 2,
  className = '',
}: {
  userId?: string | null
  name: string
  size?: number
  /** URL conocida (relativa "/uploads/..." o absoluta). Tiene prioridad sobre userId. */
  src?: string | null
  color?: string
  letters?: number
  className?: string
}) {
  const version = useAvatarStore((s) => (userId ? s.versions[userId] : undefined))
  const url = src
    ? src.startsWith('http') ? src : `${API_URL}${src}`
    : userId
      ? `${API_URL}/users/${userId}/avatar${version ? `?v=${version}` : ''}`
      : null

  // Guardamos la URL que falló/cargó para resetear el estado si cambia
  const [status, setStatus] = useState<{ url: string | null; state: 'loading' | 'ok' | 'error' }>({ url, state: 'loading' })
  const current = status.url === url ? status.state : 'loading'

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden text-white font-semibold select-none ${className}`}
      style={{ width: size, height: size, backgroundColor: color, fontSize: Math.max(10, Math.round(size * 0.36)) }}
      aria-label={name}
    >
      {current !== 'ok' && <span aria-hidden>{avatarInitials(name, letters)}</span>}
      {url && current !== 'error' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          loading="lazy"
          onLoad={() => setStatus({ url, state: 'ok' })}
          onError={() => setStatus({ url, state: 'error' })}
          className={`absolute inset-0 w-full h-full object-cover ${current === 'ok' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </span>
  )
}
