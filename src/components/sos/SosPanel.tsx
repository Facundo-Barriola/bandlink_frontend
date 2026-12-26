'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Siren, X } from 'lucide-react'
import { PlacePicker, type PickedPlace } from '@/components/events/PlacePicker'
import { DateTimePicker } from '@/components/ui/date-time-picker'
import { musiciansApi } from '@/lib/api/musicians'
import { sosApi, type Sos } from '@/lib/api/sos'
import { apiErrorMessage } from '@/lib/booking-format'
import { fromLocalInput, toLocalInput } from '@/lib/event-format'
import type { InstrumentLevel } from '@/types/musician'
import { formatSosDate, formatSosPlace } from './sos-format'

const LEVELS: InstrumentLevel[] = ['Principiante', 'Intermedio', 'Avanzado', 'Profesional']

/** SOS de la banda, para el dueño y los administradores. */
export function SosPanel({ bandId }: { bandId: string }) {
  const queryClient = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [notified, setNotified] = useState<number | null>(null)

  const { data: list = [] } = useQuery({
    queryKey: ['sos', 'band', bandId],
    queryFn: () => sosApi.listByBand(bandId),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['sos'] })
  const release = useMutation({ mutationFn: sosApi.release, onSuccess: refresh })
  const cancel = useMutation({ mutationFn: sosApi.cancel, onSuccess: refresh })
  const error = release.error ?? cancel.error

  return (
    <section className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-gray-900 text-base flex items-center gap-2">
          <Siren size={17} className="text-red-500" /> SOS músico
        </h2>
        <button
          onClick={() => { setNotified(null); setCreating(true) }}
          className="px-3 py-1.5 rounded-full text-xs font-semibold border border-red-200 text-red-500 hover:bg-red-50"
        >
          Pedir reemplazo
        </button>
      </div>

      {notified !== null && (
        <p className="text-sm text-green-700 bg-green-50 rounded-xl px-4 py-3">
          {notified === 0
            ? 'SOS publicado. Por ahora no encontramos a quién avisarle, pero queda visible para quien toque ese instrumento.'
            : `Listo: le avisamos a ${notified} ${notified === 1 ? 'músico' : 'músicos'}.`}
        </p>
      )}
      {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(error)}</p>}

      {list.length === 0 ? (
        <p className="text-sm text-gray-400">
          ¿Se les cayó alguien para una fecha? Avisamos a músicos que tocan ese instrumento y el primero que acepta entra al chat de la banda.
        </p>
      ) : (
        list.map((sos) => (
          <BandSosRow
            key={sos.sos_id}
            sos={sos}
            busy={release.isPending || cancel.isPending}
            onRelease={() => release.mutate(sos.sos_id)}
            onCancel={() => cancel.mutate(sos.sos_id)}
          />
        ))
      )}

      {creating && (
        <CreateSosModal
          bandId={bandId}
          onClose={() => setCreating(false)}
          onCreated={(count) => { setCreating(false); setNotified(count); refresh() }}
        />
      )}
    </section>
  )
}

function BandSosRow({ sos, busy, onRelease, onCancel }: { sos: Sos; busy: boolean; onRelease: () => void; onCancel: () => void }) {
  const player = sos.accepted_user
  const [now] = useState(() => Date.now())
  const upcoming = new Date(sos.starts_at).getTime() > now
  return (
    <div className="border border-gray-100 rounded-xl p-4 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">{sos.instrument.name}{sos.min_level && ` · ${sos.min_level} o más`}</p>
          <p className="text-xs text-gray-500">{formatSosDate(sos.starts_at)} · {formatSosPlace(sos)}</p>
        </div>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${player ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
          {player ? 'Cubierto' : 'Buscando'}
        </span>
      </div>
      {player && (
        <p className="text-sm text-gray-600">
          Lo cubre{' '}
          <Link href={`/perfil/${player.user_id}`} className="font-semibold text-[#65558F] hover:underline">
            {player.display_name || player.username}
          </Link>
          . Ya está en el chat de la banda.
        </p>
      )}
      {upcoming && (
        <div className="flex gap-3 text-xs font-semibold">
          {player && <button onClick={onRelease} disabled={busy} className="text-[#65558F] hover:underline disabled:opacity-50">Buscar otro</button>}
          <button onClick={onCancel} disabled={busy} className="text-red-500 hover:underline disabled:opacity-50">Cancelar SOS</button>
        </div>
      )}
    </div>
  )
}

function CreateSosModal({ bandId, onClose, onCreated }: { bandId: string; onClose: () => void; onCreated: (notified: number) => void }) {
  const [instrumentId, setInstrumentId] = useState('')
  const [level, setLevel] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [place, setPlace] = useState<PickedPlace | null>(null)
  const [message, setMessage] = useState('')

  const { data: instruments = [] } = useQuery({
    queryKey: ['musicians', 'catalog', 'instruments'],
    queryFn: musiciansApi.getInstrumentCatalog,
    staleTime: Infinity,
  })
  const create = useMutation({
    mutationFn: () =>
      sosApi.create(bandId, {
        instrument_id: instrumentId,
        min_level: level || undefined,
        starts_at: fromLocalInput(startsAt)!,
        place_id: place?.place_id,
        message: message.trim() || undefined,
      }),
    onSuccess: (r) => onCreated(r.notified),
  })

  const inputClass = 'w-full border p-3 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#65558F] border-[#65558F]/50 text-[#65558F] bg-white'
  const labelClass = 'block text-xs font-semibold text-gray-600 mb-1'

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-6 flex flex-col gap-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-gray-900 text-base flex items-center gap-2"><Siren size={17} className="text-red-500" /> Pedir reemplazo</h2>
          <button onClick={onClose} aria-label="Cerrar" className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400"><X size={16} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="sos-instrumento" className={labelClass}>Instrumento *</label>
            <select id="sos-instrumento" value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)} className={inputClass}>
              <option value="">Elegí…</option>
              {instruments.map((i) => <option key={i.instrument_id} value={i.instrument_id}>{i.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="sos-nivel" className={labelClass}>Nivel mínimo</label>
            <select id="sos-nivel" value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>
              <option value="">Cualquiera</option>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div>
          <p className={labelClass}>¿Cuándo es? *</p>
          <DateTimePicker value={startsAt} onChange={setStartsAt} min={toLocalInput(new Date().toISOString())} placeholder="Fecha y hora" />
        </div>
        <div>
          <p className={labelClass}>¿Dónde?</p>
          <PlacePicker value={place} onChange={setPlace} />
        </div>
        <div>
          <label htmlFor="sos-mensaje" className={labelClass}>Mensaje</label>
          <textarea
            id="sos-mensaje" rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Qué tocan, si hay ensayo previo, si se paga…" className={`${inputClass} resize-none`}
          />
        </div>
        {create.isError && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(create.error)}</p>}
        <button
          onClick={() => create.mutate()}
          disabled={!instrumentId || !startsAt || create.isPending}
          className="rounded-full py-3 text-sm font-semibold text-white bg-red-500 hover:bg-red-600 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {create.isPending && <Loader2 size={14} className="animate-spin" />} Enviar SOS
        </button>
      </div>
    </div>
  )
}
