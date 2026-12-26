'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Plus, X } from 'lucide-react'
import { PlacePicker, type PickedPlace } from '@/components/events/PlacePicker'
import { rehearsalsApi, type Availability, type AvailabilitySlot } from '@/lib/api/rehearsals'
import { apiErrorMessage } from '@/lib/booking-format'

/** De lunes a domingo, con el número de día que usa el backend (0 = domingo). */
const DAYS = [
  { day: 1, label: 'Lunes' }, { day: 2, label: 'Martes' }, { day: 3, label: 'Miércoles' },
  { day: 4, label: 'Jueves' }, { day: 5, label: 'Viernes' }, { day: 6, label: 'Sábado' }, { day: 0, label: 'Domingo' },
]
const PRESETS = [
  { label: 'Noches de semana (19 a 23)', days: [1, 2, 3, 4, 5], start: 19 * 60, end: 23 * 60 },
  { label: 'Fines de semana (14 a 20)', days: [6, 0], start: 14 * 60, end: 20 * 60 },
]

/** Cada media hora. "24:00" es el final del día. */
const TIMES = Array.from({ length: 49 }, (_, i) => i * 30)
const formatMinute = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Horarios semanales y zona del músico: los usan el ensayo inteligente y el SOS. */
export function AvailabilityModal({ onClose }: { onClose: () => void }) {
  const { data, isError } = useQuery({
    queryKey: ['rehearsals', 'availability'],
    queryFn: rehearsalsApi.getAvailability,
    // El formulario se arma una sola vez: refrescar de fondo pisaría lo que se está editando
    refetchOnWindowFocus: false,
  })

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl p-6 flex flex-col gap-4 shadow-2xl max-h-[90vh]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-gray-900 text-base">Mi disponibilidad</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Cuándo podés ensayar o tocar en una semana normal. Tus bandas no ven los horarios, solo las opciones que salen de cruzarlos.
            </p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400">
            <X size={16} />
          </button>
        </div>
        {data ? (
          <AvailabilityForm initial={data} onClose={onClose} />
        ) : isError ? (
          <p className="text-sm text-gray-500 text-center py-10">No pudimos cargar tu disponibilidad.</p>
        ) : (
          <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
        )}
      </div>
    </div>
  )
}

function AvailabilityForm({ initial, onClose }: { initial: Availability; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [slots, setSlots] = useState<AvailabilitySlot[]>(initial.slots)
  const [place, setPlace] = useState<PickedPlace | null>(
    initial.place
      ? {
          place_id: initial.place.place_id,
          label: [initial.place.name, initial.place.city].filter((v, i, a) => v && a.indexOf(v) === i).join(', '),
          lat: initial.place.lat ?? undefined,
          lng: initial.place.lng ?? undefined,
        }
      : null,
  )

  const save = useMutation({
    mutationFn: () => rehearsalsApi.updateAvailability({ slots, place_id: place?.place_id ?? null }),
    onSuccess: (saved) => {
      queryClient.setQueryData(['rehearsals', 'availability'], saved)
      queryClient.invalidateQueries({ queryKey: ['rehearsals'] })
      queryClient.invalidateQueries({ queryKey: ['sos'] })
      queryClient.invalidateQueries({ queryKey: ['musician-profile'] })
      onClose()
    },
  })

  const add = (days: number[], start: number, end: number) =>
    setSlots((s) => [...s, ...days.map((day_of_week) => ({ day_of_week, start_minute: start, end_minute: end }))])
  const update = (slot: AvailabilitySlot, change: Partial<AvailabilitySlot>) =>
    setSlots((s) => s.map((x) => (x === slot ? { ...x, ...change } : x)))

  const selectClass = 'border border-[#65558F]/30 rounded-lg px-2 py-1.5 text-sm text-[#65558F] bg-white focus:outline-none focus:ring-2 focus:ring-[#65558F]'

  return (
    <>
      <div className="overflow-y-auto flex flex-col gap-4 -mx-1 px-1">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => add(p.days, p.start, p.end)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#65558F1A] text-[#65558F] hover:bg-[#65558F]/20"
            >
              <Plus size={12} /> {p.label}
            </button>
          ))}
        </div>

        <ul className="flex flex-col divide-y divide-gray-100">
          {DAYS.map(({ day, label }) => {
            const daySlots = slots.filter((s) => s.day_of_week === day)
            return (
              <li key={day} className="py-2.5 flex items-start gap-3">
                <span className="w-20 shrink-0 text-sm font-semibold text-gray-700 pt-1.5">{label}</span>
                <div className="flex-1 flex flex-col gap-2">
                  {daySlots.length === 0 && <span className="text-sm text-gray-400 pt-1.5">No puedo</span>}
                  {daySlots.map((slot, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <select
                        aria-label={`${label}: desde`}
                        value={slot.start_minute}
                        onChange={(e) => {
                          const start = Number(e.target.value)
                          // Mantiene el rango válido: el fin siempre queda después del inicio
                          update(slot, { start_minute: start, end_minute: Math.max(slot.end_minute, start + 30) })
                        }}
                        className={selectClass}
                      >
                        {TIMES.slice(0, -1).map((t) => <option key={t} value={t}>{formatMinute(t)}</option>)}
                      </select>
                      <span className="text-sm text-gray-400">a</span>
                      <select
                        aria-label={`${label}: hasta`}
                        value={slot.end_minute}
                        onChange={(e) => update(slot, { end_minute: Number(e.target.value) })}
                        className={selectClass}
                      >
                        {TIMES.filter((t) => t > slot.start_minute).map((t) => <option key={t} value={t}>{formatMinute(t)}</option>)}
                      </select>
                      <button
                        onClick={() => setSlots((s) => s.filter((x) => x !== slot))}
                        aria-label={`Quitar franja del ${label.toLowerCase()}`}
                        className="p-1 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => add([day], 19 * 60, 22 * 60)}
                  aria-label={`Agregar franja el ${label.toLowerCase()}`}
                  className="p-1.5 rounded-full text-[#65558F] hover:bg-[#65558F]/10"
                >
                  <Plus size={15} />
                </button>
              </li>
            )
          })}
        </ul>

        <div>
          <p className="text-sm font-semibold text-gray-700 mb-1">Tu zona <span className="font-normal text-gray-400">(opcional)</span></p>
          <PlacePicker value={place} onChange={setPlace} />
          <p className="text-xs text-gray-400 mt-1">
            Sirve para priorizar salas cercanas y avisarte de SOS por tu zona. Con el barrio alcanza; en tu perfil solo se ve la ciudad.
          </p>
        </div>
      </div>

      {save.isError && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{apiErrorMessage(save.error)}</p>}
      <button
        onClick={() => save.mutate()}
        disabled={save.isPending}
        className="rounded-full py-3 text-sm font-semibold text-white bg-[#65558F] disabled:opacity-60"
      >
        {save.isPending ? 'Guardando…' : 'Guardar disponibilidad'}
      </button>
    </>
  )
}
