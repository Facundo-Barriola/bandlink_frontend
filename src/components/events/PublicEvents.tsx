'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Ban, CalendarDays, Clock, Loader2, Lock, MapPin, Search, Users } from 'lucide-react'
import { eventsApi } from '@/lib/api/events'
import { eventHasEnded, formatEventDate, formatEventTime, formatPlace, hostName } from '@/lib/event-format'
import { loginPath } from '@/lib/login-redirect'
import { EventCard } from './EventCard'

/** Vista de eventos para visitantes sin sesión (CU13). */
export function PublicEvents({ eventId }: { eventId?: string }) {
  const returnTo = eventId ? `/eventos/${eventId}` : '/eventos'
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/eventos">
            <Image src="/logo-bandlink.png" alt="BandLink" width={80} height={80} className="object-contain" />
          </Link>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <Link href={loginPath(returnTo)} className="text-[#65558F] hover:underline">Iniciar sesión</Link>
            <Link href="/register" className="rounded-full px-4 py-2 text-white bg-[#65558F] hover:opacity-90">Crear cuenta</Link>
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
        {eventId ? <PublicEventDetail eventId={eventId} loginHref={loginPath(returnTo)} /> : <PublicEventList />}
      </main>
    </div>
  )
}

function PublicEventList() {
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setTerm(search.trim()), 400)
    return () => clearTimeout(t)
  }, [search])

  const { data: events = [], isLoading, isError } = useQuery({
    queryKey: ['public-events', term],
    queryFn: () => eventsApi.listPublic({ search: term || undefined, limit: 50 }),
  })

  return (
    <>
      <h1 className="text-2xl font-bold text-gray-900">Próximos eventos</h1>
      <div className="relative">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar eventos por nombre…"
          aria-label="Buscar eventos"
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#65558F]/40"
        />
      </div>
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <p className="text-sm text-gray-500 text-center py-16">No pudimos cargar los eventos. Probá de nuevo en un rato.</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-16">
          {term ? `No hay eventos que coincidan con “${term}”.` : 'No hay eventos públicos próximos.'}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((e) => <EventCard key={e.event_id} event={e} />)}
        </div>
      )}
    </>
  )
}

function PublicEventDetail({ eventId, loginHref }: { eventId: string; loginHref: string }) {
  const { data: event, isLoading } = useQuery({
    queryKey: ['public-events', 'detail', eventId],
    queryFn: () => eventsApi.getPublicById(eventId),
    retry: false,
  })

  if (isLoading) return <Loading />

  if (!event) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-10 text-center flex flex-col items-center gap-3">
        <Lock size={40} className="text-gray-300" />
        <p className="font-semibold text-gray-800">Este evento no está disponible</p>
        <p className="text-sm text-gray-500">Si es privado y te invitaron, iniciá sesión para verlo.</p>
        <Link href={loginHref} className="rounded-full px-5 py-2.5 text-sm font-semibold text-white bg-[#65558F]">Iniciar sesión</Link>
        <Link href="/eventos" className="text-sm font-semibold text-[#65558F] hover:underline">Ver otros eventos</Link>
      </div>
    )
  }

  const closed = !!event.is_cancelled || eventHasEnded(event)

  return (
    <>
      <Link href="/eventos" className="flex items-center gap-1.5 text-sm text-[#65558F] hover:underline w-fit">
        <ArrowLeft size={15} /> Eventos
      </Link>
      <article className="bg-white rounded-2xl shadow-sm p-6 flex flex-col gap-4">
        {event.is_cancelled && (
          <p className="flex items-center gap-2 text-sm font-semibold text-red-600 bg-red-50 rounded-xl px-4 py-3">
            <Ban size={16} /> Este evento fue cancelado{event.cancel_reason ? `: ${event.cancel_reason}` : '.'}
          </p>
        )}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 break-words">{event.title}</h1>
          <p className="text-sm text-gray-500 mt-1">Organiza {hostName(event)}</p>
        </div>
        <ul className="grid sm:grid-cols-2 gap-3 text-sm text-gray-700">
          <li className="flex gap-2"><CalendarDays size={16} className="text-[#65558F] mt-0.5 shrink-0" /><span className="first-letter:uppercase">{formatEventDate(event.starts_at)}</span></li>
          <li className="flex gap-2"><Clock size={16} className="text-[#65558F] mt-0.5 shrink-0" />{formatEventTime(event.starts_at, event.ends_at) || 'Horario a confirmar'}</li>
          <li className="flex gap-2">
            <MapPin size={16} className="text-[#65558F] mt-0.5 shrink-0" />
            <span>
              {formatPlace(event.places)}
              {event.places?.address_line1 && <span className="block text-xs text-gray-400">{event.places.address_line1}</span>}
            </span>
          </li>
          <li className="flex gap-2">
            <Users size={16} className="text-[#65558F] mt-0.5 shrink-0" />
            {event.available_capacity === 0
              ? 'Aforo completo'
              : `${event.attending_count} ${event.attending_count === 1 ? 'asistente' : 'asistentes'}`}
          </li>
        </ul>
        {event.description && <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{event.description}</p>}
        {!closed && (
          <Link href={loginHref} className="rounded-full px-5 py-3 text-sm font-semibold text-white text-center bg-[#65558F] hover:opacity-90">
            Iniciá sesión para confirmar asistencia
          </Link>
        )}
      </article>
    </>
  )
}

function Loading() {
  return (
    <div className="flex justify-center py-20">
      <Loader2 size={22} className="animate-spin text-gray-400" />
    </div>
  )
}
