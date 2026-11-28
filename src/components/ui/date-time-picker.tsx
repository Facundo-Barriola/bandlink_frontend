'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react'

const BRAND = '#65558F'
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const QUICK_TIMES = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00']
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45']

/** "YYYY-MM-DDTHH:mm" (mismo formato que <input type="datetime-local">) */
type LocalValue = string

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function parse(value: LocalValue) {
  if (!value) return null
  const [date, time = '00:00'] = value.split('T')
  const [y, m, d] = date.split('-').map(Number)
  if (!y || !m || !d) return null
  return { date, time: time.slice(0, 5), y, m: m - 1, d }
}

function formatLabel(value: LocalValue) {
  const p = parse(value)
  if (!p) return null
  const dt = new Date(p.y, p.m, p.d)
  const day = dt.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${p.time} h`
}

/**
 * Selector de fecha y hora con calendario propio (reemplaza a datetime-local).
 * value/onChange usan el formato "YYYY-MM-DDTHH:mm".
 */
export function DateTimePicker({
  value,
  onChange,
  min,
  placeholder = 'Elegí fecha y hora',
  defaultTime = '21:00',
  align = 'left',
  clearable = false,
}: {
  value: LocalValue
  onChange: (v: LocalValue) => void
  /** Fecha/hora mínima (mismo formato). Deshabilita los días anteriores. */
  min?: LocalValue
  placeholder?: string
  defaultTime?: string
  align?: 'left' | 'right'
  clearable?: boolean
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const parsed = parse(value)
  const minParsed = parse(min ?? '')
  const todayStr = ymd(new Date())

  const initialMonth = parsed ?? minParsed
  const [view, setView] = useState(() => {
    const base = initialMonth ? new Date(initialMonth.y, initialMonth.m, 1) : new Date()
    return { y: base.getFullYear(), m: base.getMonth() }
  })

  // Al abrir, mostramos el mes del valor elegido (o del mínimo).
  useEffect(() => {
    if (!open) return
    const p = parse(value) ?? parse(min ?? '')
    if (p) setView({ y: p.y, m: p.m })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Cerrar con click afuera o Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const days = useMemo(() => {
    const first = new Date(view.y, view.m, 1)
    const offset = (first.getDay() + 6) % 7 // semana arranca el lunes
    const count = new Date(view.y, view.m + 1, 0).getDate()
    const cells: (Date | null)[] = Array(offset).fill(null)
    for (let d = 1; d <= count; d++) cells.push(new Date(view.y, view.m, d))
    return cells
  }, [view])

  const time = parsed?.time ?? defaultTime
  const [hh, mm] = time.split(':')

  const setDate = (d: Date) => onChange(`${ymd(d)}T${time}`)
  const setTime = (t: string) => onChange(`${parsed?.date ?? minParsed?.date ?? todayStr}T${t}`)

  const isDisabled = (d: Date) => !!minParsed && ymd(d) < minParsed.date
  const monthLabel = new Date(view.y, view.m, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  const shiftMonth = (delta: number) =>
    setView((v) => {
      const d = new Date(v.y, v.m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

  const label = formatLabel(value)
  const minuteOptions = MINUTES.includes(mm) ? MINUTES : [...MINUTES, mm].sort()

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center gap-2 border p-3 rounded-lg text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#65558F] border-[#65558F] ${
          open ? 'bg-[#65558F1A]' : 'bg-white hover:bg-[#65558F0D]'
        }`}
      >
        <CalendarDays size={16} className="text-[#65558F] shrink-0" />
        <span className={`flex-1 truncate text-sm ${label ? 'text-[#65558F] font-medium' : 'text-[#65558F]/50'}`}>
          {label ?? placeholder}
        </span>
        {clearable && value && (
          <span
            role="button"
            aria-label="Borrar"
            onClick={(e) => { e.stopPropagation(); onChange('') }}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={14} />
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute z-30 mt-2 w-[300px] max-w-[calc(100vw-3rem)] bg-white rounded-2xl shadow-xl border border-gray-100 p-4 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {/* Mes */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => shiftMonth(-1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-[#65558F]" aria-label="Mes anterior">
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-semibold text-[#65558F] capitalize">{monthLabel}</span>
            <button type="button" onClick={() => shiftMonth(1)} className="p-1.5 rounded-lg hover:bg-gray-100 text-[#65558F]" aria-label="Mes siguiente">
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Días */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="text-[10px] font-semibold text-gray-400 py-1">{w}</span>
            ))}
            {days.map((d, i) => {
              if (!d) return <span key={`e${i}`} />
              const key = ymd(d)
              const selected = parsed?.date === key
              const isToday = key === todayStr
              const disabled = isDisabled(d)
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => setDate(d)}
                  className={`h-8 rounded-lg text-xs font-medium transition-colors ${
                    selected
                      ? 'text-white'
                      : disabled
                        ? 'text-gray-300 cursor-not-allowed'
                        : `text-gray-700 hover:bg-[#65558F1A] ${isToday ? 'ring-1 ring-[#65558F]/40' : ''}`
                  }`}
                  style={selected ? { backgroundColor: BRAND } : undefined}
                >
                  {d.getDate()}
                </button>
              )
            })}
          </div>

          {/* Hora */}
          <div className="mt-4 pt-3 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={14} className="text-[#65558F]" />
              <span className="text-xs font-semibold text-[#65558F] uppercase tracking-wide">Hora</span>
              <div className="ml-auto flex items-center gap-1">
                <select
                  value={hh}
                  onChange={(e) => setTime(`${e.target.value}:${mm}`)}
                  className="border border-[#65558F]/40 rounded-lg px-2 py-1 text-sm text-[#65558F] bg-white focus:outline-none focus:ring-2 focus:ring-[#65558F]"
                >
                  {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
                <span className="text-[#65558F] font-semibold">:</span>
                <select
                  value={mm}
                  onChange={(e) => setTime(`${hh}:${e.target.value}`)}
                  className="border border-[#65558F]/40 rounded-lg px-2 py-1 text-sm text-[#65558F] bg-white focus:outline-none focus:ring-2 focus:ring-[#65558F]"
                >
                  {minuteOptions.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTime(t)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    parsed && time === t ? 'text-white border-transparent' : 'text-[#65558F] border-[#65558F]/30 hover:bg-[#65558F1A]'
                  }`}
                  style={parsed && time === t ? { backgroundColor: BRAND } : undefined}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={!parsed}
              className="px-4 py-1.5 rounded-full text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: BRAND }}
            >
              Listo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
