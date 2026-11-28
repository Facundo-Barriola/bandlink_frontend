'use client'

import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { MapPin, Map as MapIcon, X } from 'lucide-react'
import { geoApi } from '@/lib/api/geo'
import type { MapboxFeature, PickedPoint } from './MapPointPicker'

// mapbox-gl usa window/WebGL: el modal se carga solo en el cliente.
const MapPointPicker = dynamic(() => import('./MapPointPicker'), { ssr: false })

const inputClass =
  'w-full border p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#65558F] border-[#65558F] placeholder-[#65558F]/50 text-[#65558F]'

export interface PickedPlace {
  place_id: string
  label: string
  lat?: number
  lng?: number
}

/** Arma el DTO de /geo/places a partir de un resultado de Mapbox. */
function featureContext(f: MapboxFeature | null) {
  const ctx = f?.context ?? []
  const find = (prefix: string) => ctx.find((c) => c.id.startsWith(prefix))?.text ?? null
  return {
    city: find('place'),
    region: find('region'),
    country: find('country'),
    postal_code: find('postcode'),
  }
}

/**
 * Buscador de direcciones con Mapbox. Al elegir un resultado lo registra en
 * /geo/places y devuelve el place_id para asociarlo al evento.
 */
export function PlacePicker({
  value,
  onChange,
}: {
  value: PickedPlace | null
  onChange: (p: PickedPlace | null) => void
}) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<MapboxFeature[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mapOpen, setMapOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = (text: string) => {
    setQ(text)
    setError(null)
    if (timer.current) clearTimeout(timer.current)
    if (text.trim().length < 3) { setResults([]); return }
    timer.current = setTimeout(async () => {
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
      if (!token) { setError('Falta NEXT_PUBLIC_MAPBOX_TOKEN para buscar direcciones.'); return }
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(text)}.json?access_token=${token}&language=es&limit=5&country=ar&types=poi,address,place,neighborhood`
      try {
        const res = await fetch(url)
        const json = await res.json()
        setResults(json.features ?? [])
      } catch {
        setError('No se pudo buscar la dirección.')
      }
    }, 300)
  }

  const select = async (f: MapboxFeature) => {
    const [lng, lat] = f.geometry.coordinates
    setResults([])
    setSaving(true)
    try {
      const place = await geoApi.createPlace({
        name: f.text,
        lat,
        lng,
        address_line1: f.place_name,
        ...featureContext(f),
        mapbox_id: f.properties?.mapbox_id ?? f.id,
      })
      onChange({ place_id: place.place_id, label: f.place_name, lat, lng })
      setQ('')
    } catch {
      setError('No se pudo guardar el lugar. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  /** Punto elegido a mano en el mapa → se registra como place. */
  const confirmMapPoint = async (p: PickedPoint) => {
    setError(null)
    try {
      const address = p.feature?.place_name ?? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`
      const place = await geoApi.createPlace({
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        address_line1: address,
        ...featureContext(p.feature),
        // Sin mapbox_id: el punto exacto y el nombre los define el usuario, no deduplicamos.
        mapbox_id: null,
      })
      const label = p.feature && p.name !== p.feature.text ? `${p.name} — ${address}` : address
      onChange({ place_id: place.place_id, label, lat: p.lat, lng: p.lng })
      setMapOpen(false)
    } catch {
      setError('No se pudo guardar el lugar. Intentá de nuevo.')
      setMapOpen(false)
    }
  }

  const mapModal = mapOpen && (
    <MapPointPicker
      initial={value?.lat != null && value?.lng != null ? { lat: value.lat, lng: value.lng } : null}
      onClose={() => setMapOpen(false)}
      onConfirm={confirmMapPoint}
    />
  )

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#65558F] px-3 py-2.5 text-sm text-[#65558F]">
        <span className="flex items-center gap-2 min-w-0">
          <MapPin size={15} className="shrink-0" />
          <span className="truncate">{value.label}</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setMapOpen(true)} title="Ajustar en el mapa" className="text-[#65558F]/70 hover:text-[#65558F]">
            <MapIcon size={15} />
          </button>
          <button type="button" onClick={() => onChange(null)} title="Quitar lugar" className="text-gray-400 hover:text-gray-600">
            <X size={15} />
          </button>
        </span>
        {mapModal}
      </div>
    )
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          type="text"
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder={saving ? 'Guardando lugar…' : 'Buscá el lugar o la dirección…'}
          disabled={saving}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => setMapOpen(true)}
          disabled={saving}
          title="Elegir el lugar en un mapa"
          className="shrink-0 flex items-center gap-1.5 px-3 rounded-lg border border-[#65558F] text-sm font-medium text-[#65558F] hover:bg-[#65558F1A] disabled:opacity-50"
        >
          <MapIcon size={16} /> Mapa
        </button>
      </div>
      {results.length > 0 && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-[#65558F]/30 rounded-xl shadow-lg max-h-56 overflow-y-auto">
          {results.map((f) => (
            <button
              key={f.id}
              type="button"
              onMouseDown={() => select(f)}
              className="w-full text-left px-4 py-2.5 hover:bg-[#65558F]/10 transition-colors text-sm text-[#65558F]"
            >
              {f.place_name}
            </button>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      {mapModal}
    </div>
  )
}
