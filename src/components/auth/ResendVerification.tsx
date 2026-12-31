'use client'

import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/lib/api/auth'
import { apiErrorMessage } from '@/lib/booking-format'
import { AuthError, AuthSuccess } from '@/components/auth/AuthCard'

/** Reenvía el link de verificación sin necesidad de tener sesión. */
export function ResendVerification({ email }: { email: string }) {
  const resend = useMutation({ mutationFn: () => authApi.resendVerificationByEmail(email) })

  if (resend.isSuccess) return <AuthSuccess msg="Te enviamos un nuevo link. Revisá también la carpeta de spam." />
  return (
    <div className="flex flex-col gap-2">
      {resend.isError && <AuthError msg={apiErrorMessage(resend.error)} />}
      <button
        type="button"
        onClick={() => resend.mutate()}
        disabled={resend.isPending}
        className="text-sm font-semibold underline text-[#65558F] disabled:opacity-50"
      >
        {resend.isPending ? 'Enviando…' : 'Reenviar mail de verificación'}
      </button>
    </div>
  )
}
