'use client'

import { Pencil, Plus } from 'lucide-react'

const SPOTIFY_LINK = /^https:\/\/open\.spotify\.com\/(artist|album|track|playlist)\/([A-Za-z0-9]{22})$/

function SpotifyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#1DB954]" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.516 17.318a.75.75 0 0 1-1.032.25c-2.827-1.727-6.387-2.117-10.578-1.16a.75.75 0 1 1-.334-1.463c4.587-1.047 8.52-.596 11.695 1.341a.75.75 0 0 1 .249 1.032zm1.47-3.268a.937.937 0 0 1-1.288.308c-3.233-1.987-8.163-2.563-11.984-1.403a.937.937 0 0 1-.578-1.786c4.37-1.314 9.8-.678 13.542 1.594a.937.937 0 0 1 .308 1.287zm.127-3.402C15.27 8.45 9.395 8.25 5.92 9.303a1.125 1.125 0 1 1-.652-2.154c4.024-1.218 10.718-.982 14.944 1.58a1.125 1.125 0 0 1-1.098 1.919z" />
    </svg>
  )
}

/**
 * Reproductor embebido de Spotify para perfiles de músicos y bandas.
 * No usa la API ni pide conectar una cuenta: alcanza con el link público.
 */
export function SpotifySection({
  url,
  canEdit,
  onEdit,
}: {
  url?: string | null
  canEdit: boolean
  onEdit: () => void
}) {
  // El backend ya guarda el link limpio; validarlo acá evita embeber cualquier otra página
  const match = url ? SPOTIFY_LINK.exec(url) : null
  if (!match && !canEdit) return null

  return (
    <section className="bg-white rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <SpotifyIcon />
          <h2 className="text-base font-bold text-gray-900">Música</h2>
        </div>
        {canEdit && (
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#65558F]/40 text-[#65558F] hover:bg-[#65558F]/10"
          >
            {match ? <Pencil size={12} /> : <Plus size={12} />}
            {match ? 'Cambiar' : 'Agregar'}
          </button>
        )}
      </div>
      {match ? (
        <iframe
          title="Reproductor de Spotify"
          src={`https://open.spotify.com/embed/${match[1]}/${match[2]}`}
          width="100%"
          height={match[1] === 'track' ? 152 : 352}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          className="rounded-xl border-0"
        />
      ) : (
        <p className="text-sm text-gray-400 text-center py-6">
          Pegá un link de Spotify para que escuchen tu música desde acá.
        </p>
      )}
    </section>
  )
}

/** Campo para pegar el link, compartido por los formularios de perfil y banda. */
export function SpotifyLinkInput({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (value: string) => void
  className: string
}) {
  return (
    <>
      <input
        type="text"
        inputMode="url"
        aria-label="Link de Spotify"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://open.spotify.com/artist/…"
        className={className}
      />
      <p className="text-xs text-gray-400 mt-1">
        Artista, álbum, canción o playlist. En Spotify: Compartir → Copiar enlace. Dejalo vacío para quitarlo.
      </p>
    </>
  )
}
