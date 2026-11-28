'use client'

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { X, LocateFixed, Loader2, MapPin } from 'lucide-react'

const BRAND = '#65558F'
const DEFAULT_CENTER = { lat: -34.6037, lng: -58.3816 } // CABA

export interface MapboxFeature {
  id: string
  place_name: string
  text: string
  geometry: { coordinates: [number, number] }
  properties?: { mapbox_id?: string; address?: string }
  context?: { id: string; text: string }[]
}

export interface PickedPoint {
  lat: number
  lng: number
  /** Resultado de geocodificación inversa (puede faltar si no hubo match). */
  feature: MapboxFeature | null
  /** Nombre del lugar, editable por el usuario (ej. "Niceto Club"). */
  name: string
}

/** Geocodificación inversa con Mapbox: coordenadas → dirección. */
async function reverseGeocode(lat: number, lng: number): Promise<MapboxFeature | null> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
  if (!token) return null
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${token}&language=es&limit=1&types=address,poi,neighborhood,place`
  try {
    const res = await fetch(url)
    const json = await res.json()
    return json.features?.[0] ?? null
  } catch {
    return null
  }
}

/**
 * Modal con un mapa para elegir un punto (click o arrastrando el pin).
 * Devuelve las coordenadas, la dirección encontrada y un nombre editable.
 */
export default function MapPointPicker({
  initial,
  onClose,
  onConfirm,
}: {
  initial?: { lat: number; lng: number } | null
  onClose: () => void
  onConfirm: (p: PickedPoint) => void | Promise<void>
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)
  const reqId = useRef(0)

  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(initial ?? null)
  const [feature, setFeature] = useState<MapboxFeature | null>(null)
  const [name, setName] = useState('')
  const nameTouched = useRef(false)
  const [resolving, setResolving] = useState(false)
  const [saving, setSaving] = useState(false)

  const placePoint = async (lat: number, lng: number) => {
    setPoint({ lat, lng })
    const map = mapRef.current
    if (map) {
      if (!markerRef.current) {
        markerRef.current = new mapboxgl.Marker({ color: BRAND, draggable: true })
          .setLngLat([lng, lat])
          .addTo(map)
        markerRef.current.on('dragend', () => {
          const p = markerRef.current!.getLngLat()
          placePoint(p.lat, p.lng)
        })
      } else {
        markerRef.current.setLngLat([lng, lat])
      }
    }
    const id = ++reqId.current
    setResolving(true)
    const f = await reverseGeocode(lat, lng)
    if (id !== reqId.current) return // llegó una respuesta vieja
    setFeature(f)
    setResolving(false)
    if (!nameTouched.current) setName(f?.text ?? '')
  }

  useEffect(() => {
    if (!containerRef.current) return
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''
    const start = initial ?? DEFAULT_CENTER
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [start.lng, start.lat],
      zoom: initial ? 15 : 12,
      language: 'es',
    })
    mapRef.current = map
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
    map.getCanvas().style.cursor = 'crosshair'
    map.on('click', (e) => placePoint(e.lngLat.lat, e.lngLat.lng))
    map.on('load', () => {
      map.resize() // por si el modal todavía se estaba montando al crear el mapa
      if (initial) placePoint(initial.lat, initial.lng)
    })

    // Si no hay punto inicial, centramos en la ubicación del usuario (si la da).
    if (!initial && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => map.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 14 }),
        () => {},
        { timeout: 5000 },
      )
    }

    return () => {
      markerRef.current?.remove()
      markerRef.current = null
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const locateMe = () => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords
      mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 16 })
      placePoint(latitude, longitude)
    })
  }

  const confirm = async () => {
    if (!point) return
    setSaving(true)
    try {
      await onConfirm({ ...point, feature, name: name.trim() || feature?.text || 'Ubicación seleccionada' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#65558F]">Elegí el lugar en el mapa</h3>
            <p className="text-xs text-gray-400">Hacé click en el mapa o arrastrá el pin para ajustar la ubicación.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="relative h-[55vh] min-h-[300px]">
          {/* w-full/h-full: mapbox pisa "position" con .mapboxgl-map, así que absolute+inset deja el div en 0px */}
          <div ref={containerRef} className="w-full h-full" />
          <button
            type="button"
            onClick={locateMe}
            title="Usar mi ubicación"
            className="absolute left-3 top-3 z-10 flex items-center gap-1.5 bg-white rounded-lg shadow px-3 py-2 text-xs font-medium text-[#65558F] hover:bg-gray-50"
          >
            <LocateFixed size={14} /> Mi ubicación
          </button>
        </div>

        <div className="px-5 py-4 flex flex-col gap-3 shrink-0 border-t border-gray-100">
          <div className="flex items-start gap-2 text-sm text-[#65558F] min-h-[20px]">
            <MapPin size={16} className="shrink-0 mt-0.5" />
            {!point && <span className="text-gray-400">Todavía no elegiste ningún punto.</span>}
            {point && resolving && <span className="flex items-center gap-1.5 text-gray-400"><Loader2 size={13} className="animate-spin" /> Buscando dirección…</span>}
            {point && !resolving && (
              <span>{feature?.place_name ?? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`}</span>
            )}
          </div>

          {point && (
            <div>
              <label className="block text-xs font-semibold text-[#65558F] uppercase tracking-wide mb-1.5">Nombre del lugar</label>
              <input
                value={name}
                onChange={(e) => { nameTouched.current = true; setName(e.target.value.slice(0, 80)) }}
                placeholder="Ej. Niceto Club"
                className="w-full border p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#65558F] border-[#65558F] placeholder-[#65558F]/50 text-[#65558F] text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-full text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200">
              Cancelar
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={!point || resolving || saving}
              className="px-5 py-2 rounded-full text-sm font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: BRAND }}
            >
              {saving ? 'Guardando…' : 'Usar esta ubicación'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
