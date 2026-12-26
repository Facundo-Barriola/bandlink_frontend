/** Link al login que después vuelve a `returnTo`. */
export function loginPath(returnTo: string) {
  return `/login?next=${encodeURIComponent(returnTo)}`
}

/** A dónde ir después de iniciar sesión. Solo rutas internas: evita redirigir a otro sitio. */
export function postLoginPath() {
  if (typeof window === 'undefined') return '/dashboard'
  const next = new URLSearchParams(window.location.search).get('next')
  return next && /^\/(?![/\\])/.test(next) ? next : '/dashboard'
}
