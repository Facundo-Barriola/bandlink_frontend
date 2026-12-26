import type { Sos } from '@/lib/api/sos'

/** El SOS guarda el instante real (como los eventos), así que se muestra en hora local. */
export function formatSosDate(iso: string) {
  const text = new Date(iso).toLocaleString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false,
  })
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} h`
}

export function formatSosPlace({ place }: Sos) {
  if (!place) return 'Lugar a confirmar'
  return [place.name, place.city].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ')
}
