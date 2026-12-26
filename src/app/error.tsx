'use client'

import { useEffect } from 'react'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm p-10 text-center flex flex-col items-center gap-3 max-w-md">
        <h1 className="text-lg font-bold text-gray-900">Algo salió mal</h1>
        <p className="text-sm text-gray-500">No pudimos mostrar esta página. Probá de nuevo.</p>
        <button onClick={reset} className="mt-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white bg-[#65558F]">
          Reintentar
        </button>
      </div>
    </main>
  )
}
