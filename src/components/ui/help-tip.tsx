'use client'

import { useId, useState } from 'react'
import { HelpCircle } from 'lucide-react'

/**
 * Ícono "?" con un tooltip de ayuda contextual (RNF 3.8).
 * Se muestra con hover, foco de teclado o tap (mobile).
 */
export function HelpTip({ text, className = '' }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()

  return (
    <span className={`relative inline-flex align-middle ${className}`}>
      <button
        type="button"
        aria-label="Ayuda"
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="text-[#65558F]/60 hover:text-[#65558F] focus:outline-none focus:text-[#65558F]"
      >
        <HelpCircle size={13} />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 w-56 rounded-lg bg-gray-900 px-3 py-2 text-[11px] font-normal normal-case tracking-normal leading-snug text-white shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  )
}
