'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, CalendarDays, Check, Loader2, MapPin, MessageCircle, Siren } from 'lucide-react'
import { AppNavbar } from '@/components/AppNavbar'
import { AvailabilityModal } from '@/components/rehearsals/AvailabilityModal'
import { formatSosDate, formatSosPlace } from '@/components/sos/sos-format'
import { chatApi } from '@/lib/api/chat'
import { sosApi, type Sos } from '@/lib/api/sos'
import { apiErrorMessage } from '@/lib/booking-format'

/** Reemplazos que el músico puede cubrir. */
export default function SosPage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [availabilityOpen, setAvailabilityOpen] = useState(false)
  const [now] = useState(() => Date.now())

  const { data, isLoading, isError } = useQuery({ queryKey: ['sos', 'mine'], queryFn: sosApi.listForMe })
  const goToChat = (c: { conversation_id: string }) => router.push(`/chat/${c.conversation_id}`)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['sos'] })

  const accept = useMutation({ mutationFn: sosApi.accept, onSuccess: goToChat, onSettled: refresh })
  const withdraw = useMutation({ mutationFn: sosApi.withdraw, onSettled: refresh })
  const openChat = useMutation({ mutationFn: chatApi.openBandConversation, onSuccess: goToChat })
  const busy = accept.isPending || withdraw.isPending || openChat.isPending
  const error = accept.error ?? withdraw.error ?? openChat.error

  return (
    <div className="min-h-screen bg-gray-100">
      <AppNavbar />
      {availabilityOpen && <AvailabilityModal onClose={() => setAvailabilityOpen(false)} />}
      <main className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Siren size={20} className="text-red-500" /> SOS músico</h1>
            <p className="text-sm text-gray-500 mt-1">Bandas que necesitan un reemplazo urgente de lo que tocás.</p>
          </div>
          <button
            onClick={() => setAvailabilityOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-[#65558F]/40 text-[#65558F] bg-white hover:bg-[#65558F]/10"
          >
            <CalendarClock size={13} /> Mi disponibilidad
          </button>
        </header>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(error)}</p>}

        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-[#65558F]" /></div>
        ) : isError || !data ? (
          <p className="bg-white rounded-2xl shadow-sm p-10 text-center text-sm text-gray-500">No pudimos cargar los SOS.</p>
        ) : (
          <>
            {data.accepted.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="font-bold text-gray-900 text-base">Los que cubrís</h2>
                {data.accepted.map((sos) => (
                  <SosCard key={sos.sos_id} sos={sos}>
                    <button
                      onClick={() => openChat.mutate(sos.band_id)}
                      disabled={busy}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#65558F] disabled:opacity-50"
                    >
                      <MessageCircle size={13} /> Chat de la banda
                    </button>
                    {new Date(sos.starts_at).getTime() > now && (
                      <button
                        onClick={() => { if (confirm('¿Te bajás? La banda va a tener que buscar a otra persona.')) withdraw.mutate(sos.sos_id) }}
                        disabled={busy}
                        className="px-4 py-2 rounded-full text-xs font-semibold border border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-50"
                      >
                        No puedo al final
                      </button>
                    )}
                  </SosCard>
                ))}
              </section>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="font-bold text-gray-900 text-base">Para vos</h2>
              {data.open.length === 0 ? (
                <p className="bg-white rounded-2xl shadow-sm p-10 text-center text-sm text-gray-500">
                  No hay SOS para tus instrumentos. Te avisamos cuando aparezca uno.
                </p>
              ) : (
                data.open.map((sos) => (
                  <SosCard key={sos.sos_id} sos={sos}>
                    <button
                      onClick={() => { if (confirm(`¿Confirmás que cubrís a ${sos.bands.name}? Cuentan con vos para esa fecha.`)) accept.mutate(sos.sos_id) }}
                      disabled={busy}
                      className="flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50"
                    >
                      {accept.isPending && accept.variables === sos.sos_id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Yo lo cubro
                    </button>
                  </SosCard>
                ))
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}

function SosCard({ sos, children }: { sos: Sos; children: React.ReactNode }) {
  return (
    <article className="bg-white rounded-2xl shadow-sm p-5 flex flex-col gap-3">
      <div>
        <p className="font-semibold text-gray-900">
          <Link href={`/bandas/${sos.band_id}`} className="hover:underline">{sos.bands.name}</Link> necesita {sos.instrument.name}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mt-1">
          <span className="flex items-center gap-1"><CalendarDays size={12} /> {formatSosDate(sos.starts_at)}</span>
          <span className="flex items-center gap-1">
            <MapPin size={12} /> {formatSosPlace(sos)}
            {sos.distance_km != null && ` · a ${sos.distance_km.toLocaleString('es-AR')} km`}
          </span>
          {sos.min_level && <span>{sos.min_level} o más</span>}
        </div>
      </div>
      {sos.message && <p className="text-sm text-gray-600 whitespace-pre-line break-words">{sos.message}</p>}
      <div className="flex flex-wrap gap-2">{children}</div>
    </article>
  )
}
