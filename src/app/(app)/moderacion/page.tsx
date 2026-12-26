'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ExternalLink, Loader2, ShieldAlert, X } from 'lucide-react'
import { AppNavbar } from '@/components/AppNavbar'
import { reviewsApi, type Report, type ReportTarget } from '@/lib/api/reviews'
import { apiErrorMessage } from '@/lib/booking-format'
import { useAuthStore } from '@/store/auth.store'

const TABS: { key: Report['status']; label: string }[] = [
  { key: 'pending', label: 'Pendientes' },
  { key: 'resolved', label: 'Resueltos' },
  { key: 'dismissed', label: 'Descartados' },
]

/** Reservas y mensajes son privados: no tienen una página que el moderador pueda abrir. */
const TARGETS: Record<ReportTarget, { label: string; href?: string }> = {
  user: { label: 'Usuario', href: '/perfil' },
  studio: { label: 'Sala', href: '/estudio' },
  band: { label: 'Banda', href: '/bandas' },
  event: { label: 'Evento', href: '/eventos' },
  booking: { label: 'Reserva' },
  message: { label: 'Mensaje' },
}

/** CU21 – Revisión de reportes. El backend valida el rol de administrador. */
export default function ModeracionPage() {
  const isAdmin = useAuthStore((s) => s.user?.isAdmin)
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<Report['status']>('pending')

  const { data: reports = [], isLoading, error } = useQuery({
    queryKey: ['reports', status],
    queryFn: () => reviewsApi.getReports(status),
    enabled: !!isAdmin,
  })

  const moderate = useMutation({
    mutationFn: ({ id, to }: { id: string; to: 'resolved' | 'dismissed' }) => reviewsApi.moderateReport(id, to),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['reports'] }),
  })
  const failure = error ?? moderate.error

  return (
    <div className="min-h-screen bg-gray-100">
      <AppNavbar />
      <main className="max-w-3xl mx-auto px-4 py-8 flex flex-col gap-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <ShieldAlert size={20} className="text-[#65558F]" /> Moderación
        </h1>

        {!isAdmin ? (
          <p className="bg-white rounded-2xl shadow-sm p-10 text-center text-sm text-gray-500">
            Esta sección es solo para administradores.
          </p>
        ) : (
          <>
            <div className="flex gap-2">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setStatus(t.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
                    status === t.key ? 'bg-[#65558F] border-[#65558F] text-white' : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {failure && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{apiErrorMessage(failure)}</p>}

            {isLoading ? (
              <div className="flex justify-center py-16"><Loader2 size={22} className="animate-spin text-gray-400" /></div>
            ) : reports.length === 0 ? (
              <p className="bg-white rounded-2xl shadow-sm p-10 text-center text-sm text-gray-500">No hay reportes acá.</p>
            ) : (
              reports.map((r) => {
                const target = TARGETS[r.target_type]
                const reporter = r.users_reports_reporter_user_idTousers
                return (
                  <article key={r.report_id} className="bg-white rounded-2xl shadow-sm p-5 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900">{r.reason}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Reportó @{reporter.username} · {new Date(r.created_at).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#65558F1A] text-[#65558F]">{target.label}</span>
                    </div>
                    {r.details && <p className="text-sm text-gray-600 whitespace-pre-line break-words">{r.details}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {target.href ? (
                        <Link
                          href={`${target.href}/${r.target_id}`}
                          target="_blank"
                          className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-[#65558F]/40 text-[#65558F] hover:bg-[#65558F]/10"
                        >
                          <ExternalLink size={13} /> Ver lo reportado
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-400 break-all">ID: {r.target_id}</span>
                      )}
                      {r.status === 'pending' && (
                        <>
                          <button
                            onClick={() => moderate.mutate({ id: r.report_id, to: 'resolved' })}
                            disabled={moderate.isPending}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-[#65558F] disabled:opacity-50"
                          >
                            <Check size={13} /> Marcar resuelto
                          </button>
                          <button
                            onClick={() => moderate.mutate({ id: r.report_id, to: 'dismissed' })}
                            disabled={moderate.isPending}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                          >
                            <X size={13} /> Descartar
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                )
              })
            )}
          </>
        )}
      </main>
    </div>
  )
}
