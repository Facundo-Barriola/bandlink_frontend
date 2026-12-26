'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Inbox, Loader2, X } from 'lucide-react'
import { bandsApi, type BandOpening } from '@/lib/api/bands'
import { apiErrorMessage } from '@/lib/booking-format'
import { UserAvatar } from '@/components/ui/user-avatar'

/** CU20 – Postulaciones recibidas en una búsqueda de integrantes. */
export function ApplicationsModal({
  bandId,
  opening,
  onClose,
}: {
  bandId: string
  opening: BandOpening
  onClose: () => void
}) {
  const qc = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const { data: applications = [], isLoading, isError } = useQuery({
    queryKey: ['bands', bandId, 'openings', opening.opening_id, 'applications'],
    queryFn: () => bandsApi.getApplications(bandId, opening.opening_id),
  })

  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      accept ? bandsApi.acceptApplication(id) : bandsApi.rejectApplication(id),
    onSuccess: () => {
      setError(null)
      // Aceptar cambia integrantes, estado de la búsqueda y las demás postulaciones
      qc.invalidateQueries({ queryKey: ['bands', bandId] })
    },
    onError: (e) => setError(apiErrorMessage(e, 'No se pudo responder la postulación.')),
  })

  // Las que canceló el propio músico no aportan nada acá
  const visible = applications.filter((a) => a.status !== 'Cancelada')
  const canRespond = opening.status === 'Abierta'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl p-6 flex flex-col gap-4 shadow-2xl max-h-[85vh]">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-gray-900 text-base">Postulaciones</h2>
            <p className="text-xs text-gray-400 mt-0.5">{opening.instrument?.name ?? 'Instrumento'}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400"
          >
            <X size={16} />
          </button>
        </div>

        {error && <p className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

        <div className="overflow-y-auto flex flex-col gap-3">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={20} className="animate-spin text-gray-300" />
            </div>
          ) : isError ? (
            <p className="text-sm text-gray-500 text-center py-8">No se pudieron cargar las postulaciones.</p>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-gray-400">
              <Inbox size={32} strokeWidth={1} />
              <p className="text-sm">Todavía no se postuló nadie.</p>
            </div>
          ) : (
            visible.map((a) => {
              const name = a.users.display_name || a.users.username
              const years = a.users.musician_profile?.years_experience
              const busy = respond.isPending && respond.variables?.id === a.application_id
              return (
                <div key={a.application_id} className="border border-gray-100 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar userId={a.user_id} name={name} size={40} />
                    <div className="flex-1 min-w-0">
                      <Link href={`/perfil/${a.user_id}`} className="text-sm font-semibold text-gray-900 hover:underline truncate block">
                        {name}
                      </Link>
                      <p className="text-xs text-gray-400">
                        @{a.users.username}
                        {years != null && ` · ${years} ${years === 1 ? 'año' : 'años'} de experiencia`}
                      </p>
                    </div>
                    {a.status !== 'Pendiente' && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          a.status === 'Aceptada' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {a.status}
                      </span>
                    )}
                  </div>
                  {a.message && <p className="text-sm text-gray-600 whitespace-pre-line break-words">{a.message}</p>}
                  {a.status === 'Pendiente' && canRespond && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => respond.mutate({ id: a.application_id, accept: true })}
                        disabled={respond.isPending}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#65558F] disabled:opacity-50"
                      >
                        {busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Aceptar
                      </button>
                      <button
                        onClick={() => respond.mutate({ id: a.application_id, accept: false })}
                        disabled={respond.isPending}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                      >
                        <X size={13} /> Rechazar
                      </button>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {canRespond && visible.some((a) => a.status === 'Pendiente') && (
          <p className="text-xs text-gray-400">Al aceptar a alguien se cierra la búsqueda y el resto queda rechazado.</p>
        )}
      </div>
    </div>
  )
}
