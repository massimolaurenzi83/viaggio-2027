import type { ButtonHTMLAttributes } from 'react'

/** Pulsante a pillola bianco con testo scuro (stile Cinema/pop). */
export default function Pulsante({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-extrabold text-notte transition active:scale-95 disabled:opacity-50 ${className}`}
    />
  )
}
