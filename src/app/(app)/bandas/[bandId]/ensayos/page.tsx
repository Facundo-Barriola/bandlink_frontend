'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, CalendarCheck, CalendarClock, CalendarX, Check, Clock, Loader2, MapPin, Sparkles, Users,
} from 'lucide-react'
import { AppNavbar } from '@/components/AppNavbar'
import { AvailabilityModal } from '@/components/rehearsals/AvailabilityModal'
import { bandsApi } from '@/lib/api/bands'
import {
  rehearsalsApi, type RehearsalOption, type RehearsalOverview, type RehearsalPlan, type RehearsalStatus,
} from '@/lib/api/rehearsals'
import { apiErrorMessage, formatBookingDate, formatBookingRange, formatMoney } from '@/lib/booking-format'
import { useAuthStore } from '@/store/auth.store'

const CLOSED_TEXT: Record<Exclude<RehearsalStatus, 'voting' | 'booked'>, string> = {
  no_agreement: 'Sin acuerdo: ninguna opción llegó a los votos necesarios.',
  unavailable: 'Las opciones votadas se ocuparon antes de cerrar.',
  cancelled: 'Votación cancelada.',
}

export default function EnsayosPage() {
  const { bandId } = useParams<{ bandId: string }>()
  const userId = useAuthStore((s) => s.user?.userId)
  const [availabilityOpen, setAvailabilityOpen] = useState(false)

  const { data: band } = useQuery({ queryKey: ['bands', bandId], queryFn: () => bandsApi.getById(bandId) })
  const { data: overview, isLoading, error } = useQuery({
    queryKey: ['rehearsals', bandId],
    queryFn: () => rehearsalsApi.getOverview(bandId),
    retry: false,
  })

  const active = overview?.plans.find((p) => p.status === 'voting')
  const history = overview?.plans.filter((p) => p.status !== 'voting') ?? []

  return (
    <div className="min-h-screen bg-gray-100">
      <AppNavbar />
      {availabilityOpen && <AvailabilityModal onClose={() => setAvailabilityOpen(false)} />}
      <main className="max-w-3xl mx-auto px-4 py-6 flex flex-col gap-5">
        <Link href={`/bandas/${bandId}`} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 w-fit">
          <ArrowLeft size={16} /> {band?.name ?? 'Banda'}
        </Link>
        <header>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles size={20} className="text-[#65558F]" /> Ensayo inteligente
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Buscamos turnos en los que pueda la banda y haya sala libre. Votan, y el ganador se reserva solo.
          </p>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-[#65558F]" /></div>
        ) : !overview || !userId ? (
          <p className="bg-white rounded-2xl shadow-sm p-10 text-center text-sm text-gray-500">
            {apiErrorMessage(error, 'No pudimos cargar los ensayos.')}
          </p>
        ) : (
          <>
            <MembersCard overview={overview} userId={userId} onEdit={() => setAvailabilityOpen(true)} />
            {active ? (
              // key: al cambiar mi voto guardado se vuelve a armar la selección
              <VotingCard
                key={`${active.plan_id}-${active.my_option_ids?.join() ?? 'sin-voto'}`}
                plan={active}
                overview={overview}
                userId={userId}
                bandId={bandId}
                canManage={active.created_by === userId || band?.owner_user_id === userId}
              />
            ) : (
              <SearchCard bandId={bandId} />
            )}
            {history.length > 0 && (
              <section className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-3">
                <h2 className="font-bold text-gray-900 text-base">Anteriores</h2>
                {history.map((p) => <ClosedPlan key={p.plan_id} plan={p} />)}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}

function MembersCard({ overview, userId, onEdit }: { overview: RehearsalOverview; userId: string; onEdit: () => void }) {
  const me = overview.members.find((m) => m.user_id === userId)
  return (
    <section className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-gray-900 text-base flex items-center gap-2">
          <Users size={17} className="text-[#65558F]" /> Disponibilidad
        </h2>
        <button
          onClick={onEdit}
          className={`px-4 py-2 rounded-full text-xs font-semibold ${
            me?.has_availability ? 'border border-[#65558F]/40 text-[#65558F] hover:bg-[#65558F]/10' : 'text-white bg-[#65558F]'
          }`}
        >
          {me?.has_availability ? 'Editar la mía' : 'Cargar la mía'}
        </button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {overview.members.map((m) => (
          <li
            key={m.user_id}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              m.has_availability ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {m.has_availability ? <Check size={12} /> : <Clock size={12} />}
            {m.user_id === userId ? 'Vos' : m.display_name || m.username}
            {!m.has_availability && ' · falta cargar'}
          </li>
        ))}
      </ul>
    </section>
  )
}

function SearchCard({ bandId }: { bandId: string }) {
  const queryClient = useQueryClient()
  const [duration, setDuration] = useState(120)
  const [days, setDays] = useState(7)
  const [maxPrice, setMaxPrice] = useState('')

  const search = useMutation({
    mutationFn: () =>
      rehearsalsApi.createPlan(bandId, {
        duration_minutes: duration,
        days,
        max_hourly_price: Number(maxPrice) > 0 ? Number(maxPrice) : undefined,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rehearsals', bandId] }),
  })

  const inputClass = 'w-full border border-[#65558F]/40 rounded-lg px-3 py-2.5 text-sm text-[#65558F] bg-white focus:outline-none focus:ring-2 focus:ring-[#65558F]'
  const labelClass = 'block text-xs font-semibold text-gray-600 mb-1'

  return (
    <section className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-4">
      <h2 className="font-bold text-gray-900 text-base">Buscar ensayo</h2>
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="duracion" className={labelClass}>Duración</label>
          <select id="duracion" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputClass}>
            {[60, 90, 120, 150, 180, 240].map((m) => <option key={m} value={m}>{(m / 60).toLocaleString('es-AR')} h</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="dias" className={labelClass}>Buscar en</label>
          <select id="dias" value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputClass}>
            <option value={7}>Próximos 7 días</option>
            <option value={14}>Próximos 14 días</option>
          </select>
        </div>
        <div>
          <label htmlFor="precio" className={labelClass}>Precio máximo por hora</label>
          <input
            id="precio" type="number" min={1} value={maxPrice} placeholder="Sin límite"
            onChange={(e) => setMaxPrice(e.target.value)} className={inputClass}
          />
        </div>
      </div>
      {search.isError && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(search.error)}</p>}
      <button
        onClick={() => search.mutate()}
        disabled={search.isPending}
        className="rounded-full py-3 text-sm font-semibold text-white bg-[#65558F] flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {search.isPending ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Buscar turnos
      </button>
      <p className="text-xs text-gray-400">
        La reserva sale a tu nombre y se paga en la sala. Podés cancelarla después desde Reservas.
      </p>
    </section>
  )
}

function VotingCard({
  plan, overview, userId, bandId, canManage,
}: {
  plan: RehearsalPlan
  overview: RehearsalOverview
  userId: string
  bandId: string
  canManage: boolean
}) {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<string[]>(plan.my_option_ids ?? [])
  const voted = plan.my_option_ids !== null

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['rehearsals', bandId] })
    queryClient.invalidateQueries({ queryKey: ['bookings'] })
  }
  const vote = useMutation({ mutationFn: (ids: string[]) => rehearsalsApi.respond(plan.plan_id, ids), onSuccess })
  const close = useMutation({ mutationFn: () => rehearsalsApi.closeNow(plan.plan_id), onSuccess })
  const cancel = useMutation({ mutationFn: () => rehearsalsApi.cancel(plan.plan_id), onSuccess })
  const busy = vote.isPending || close.isPending || cancel.isPending
  const error = vote.error ?? close.error ?? cancel.error

  const nameOf = (id: string) => {
    const m = overview.members.find((x) => x.user_id === id)
    return id === userId ? 'vos' : m?.display_name || m?.username
  }
  const pending = overview.members.filter((m) => !plan.responded_user_ids.includes(m.user_id)).map((m) => nameOf(m.user_id))
  const enoughVotes = plan.rehearsal_options.some((o) => o.votes >= overview.votes_needed)

  return (
    <section className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-4">
      <div>
        <h2 className="font-bold text-gray-900 text-base">¿Cuáles te sirven?</h2>
        <p className="text-xs text-gray-500 mt-1">
          Elegí todas las que puedas. Con el último voto, o el{' '}
          {new Date(plan.closes_at).toLocaleString('es-AR', { weekday: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })},
          se reserva la más votada (mínimo {overview.votes_needed} {overview.votes_needed === 1 ? 'voto' : 'votos'}).
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {plan.rehearsal_options.map((o) => (
          <OptionRow
            key={o.option_id}
            option={o}
            checked={selected.includes(o.option_id)}
            onToggle={() =>
              setSelected((s) => (s.includes(o.option_id) ? s.filter((x) => x !== o.option_id) : [...s, o.option_id]))
            }
            missing={overview.members.filter((m) => !o.available_user_ids.includes(m.user_id)).map((m) => nameOf(m.user_id))}
          />
        ))}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(error)}</p>}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => vote.mutate(selected)}
          disabled={busy || selected.length === 0}
          className="rounded-full px-5 py-2.5 text-sm font-semibold text-white bg-[#65558F] flex items-center gap-1.5 disabled:opacity-50"
        >
          {vote.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {voted ? 'Cambiar mi voto' : 'Votar'}
        </button>
        <button
          onClick={() => vote.mutate([])}
          disabled={busy}
          className="rounded-full px-5 py-2.5 text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          Ninguna me sirve
        </button>
      </div>

      <div className="border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">
          {voted && <span className="font-semibold text-green-700">Ya votaste. </span>}
          {pending.length > 0 && `Falta votar: ${pending.join(', ')}.`}
        </p>
        {canManage && (
          <div className="flex gap-3 text-xs font-semibold">
            {enoughVotes && (
              <button onClick={() => close.mutate()} disabled={busy} className="text-[#65558F] hover:underline disabled:opacity-50">
                Reservar ya la más votada
              </button>
            )}
            <button onClick={() => cancel.mutate()} disabled={busy} className="text-red-500 hover:underline disabled:opacity-50">
              Cancelar votación
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function OptionRow({
  option, checked, onToggle, missing,
}: {
  option: RehearsalOption
  checked: boolean
  onToggle: () => void
  missing: (string | undefined)[]
}) {
  const room = option.rehearsal_rooms
  return (
    <label
      className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
        checked ? 'border-[#65558F] bg-[#65558F1A]' : 'border-gray-200 hover:border-[#65558F]/40'
      }`}
    >
      <input type="checkbox" checked={checked} onChange={onToggle} className="mt-1 w-4 h-4 accent-[#65558F]" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900">
          <span className="capitalize">{formatBookingDate(option.starts_at)}</span> · {formatBookingRange(option.starts_at, option.ends_at)}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">{room.studios.name} · {room.name}</p>
        <p className="text-xs text-gray-500 mt-1 flex flex-wrap gap-x-3 gap-y-1">
          <span>{formatMoney(option.price)}</span>
          {option.avg_distance_km !== null && (
            <span className="flex items-center gap-1"><MapPin size={11} /> a {option.avg_distance_km.toLocaleString('es-AR')} km en promedio</span>
          )}
          <span className={missing.length === 0 ? 'text-green-700 font-semibold' : ''}>
            {missing.length === 0 ? 'Pueden todos' : `No figura disponible: ${missing.join(', ')}`}
          </span>
        </p>
      </div>
      <span className="shrink-0 text-xs font-semibold text-[#65558F]">{option.votes} {option.votes === 1 ? 'voto' : 'votos'}</span>
    </label>
  )
}

function ClosedPlan({ plan }: { plan: RehearsalPlan }) {
  const booking = plan.bookings
  if (plan.status !== 'booked' || !booking) {
    const text = plan.status === 'voting' || plan.status === 'booked' ? 'Reserva eliminada.' : CLOSED_TEXT[plan.status]
    return <PlanLine icon={CalendarX} text={text} date={plan.created_at} />
  }
  const option = plan.rehearsal_options.find((o) => o.room_id === booking.room_id)
  const cancelled = booking.status.startsWith('cancelled')
  return (
    <div className="flex items-start gap-3 rounded-xl border border-gray-100 p-4">
      {cancelled ? <CalendarX size={18} className="text-red-400 mt-0.5" /> : <CalendarCheck size={18} className="text-green-600 mt-0.5" />}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 capitalize">
          {formatBookingDate(booking.starts_at)} · {formatBookingRange(booking.starts_at, new Date(new Date(booking.starts_at).getTime() + plan.duration_minutes * 60_000).toISOString())}
        </p>
        <p className="text-xs text-gray-500">
          {option ? `${option.rehearsal_rooms.studios.name} · ${option.rehearsal_rooms.name}` : 'Sala'}{cancelled && ' · reserva cancelada'}
        </p>
      </div>
      {option && !cancelled && (
        <Link href={`/estudio/${option.rehearsal_rooms.studios.studio_id}`} className="text-xs font-semibold text-[#65558F] hover:underline">
          Ver sala
        </Link>
      )}
    </div>
  )
}

function PlanLine({ icon: Icon, text, date }: { icon: React.ElementType; text: string; date: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-4 text-sm text-gray-500">
      <Icon size={18} className="text-gray-400 shrink-0" />
      <span className="flex-1">{text}</span>
      <span className="text-xs text-gray-400 flex items-center gap-1">
        <CalendarClock size={12} /> {new Date(date).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
      </span>
    </div>
  )
}
