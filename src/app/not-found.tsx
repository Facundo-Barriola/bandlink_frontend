import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm p-10 text-center flex flex-col items-center gap-3 max-w-md">
        <p className="text-5xl font-bold text-[#65558F]">404</p>
        <h1 className="text-lg font-bold text-gray-900">No encontramos esta página</h1>
        <p className="text-sm text-gray-500">Puede que el link esté mal escrito o que ya no exista.</p>
        <Link href="/dashboard" className="mt-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white bg-[#65558F]">
          Ir al inicio
        </Link>
      </div>
    </main>
  )
}
