'use client'
import { Trash, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { estiloPapel, PAPELES, type NombrePapel } from '@/lib/papeles'
import { bs } from '@/lib/reglas'

export const c = (color: string, icono?: string) => ({ '--c': `var(--${color})`, ...(icono && { '--i': `var(--${icono})` }) }) as CSSProperties

/** Colores que se van turnando en las listas, y si llevan letra blanca. */
export const TURNO: [string, boolean][] = [
  ['amarillo', false], ['rosa', false], ['celeste', false], ['naranja', false], ['violeta', true], ['verde', false],
]

export function Cabecera({ papel, titulo, grande }: { papel: NombrePapel; titulo: string; grande?: boolean }) {
  return (
    <header className={`cabecera ${grande ? 'grande' : ''}`} style={estiloPapel(papel)}>
      <div className="etiqueta"><h1>{titulo}</h1></div>
    </header>
  )
}

export function Ventana({ titulo, monto, cerrar, children }: { titulo: string; monto?: number; cerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); cerrar() } }}
      onClick={(e) => e.target === ref.current && cerrar()}
    >
      <div className="ventana">
        <header>
          <h2>{titulo}{monto && <> <Monto de={monto} /></>}</h2>
          <button type="button" className="redondo" onClick={cerrar} aria-label="Cerrar"><X weight="bold" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

/** Pide un segundo toque antes de borrar. */
export function Borrar({ que, alBorrar, chico }: { que: string; alBorrar: () => Promise<unknown>; chico?: boolean }) {
  const [seguro, setSeguro] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    if (!seguro) return
    const t = setTimeout(() => setSeguro(false), 4000)
    return () => clearTimeout(t)
  }, [seguro])
  return (
    <button
      type="button"
      className={chico ? 'redondo' : 'boton borrar ancho'}
      data-seguro={seguro || undefined}
      disabled={ocupado}
      aria-label={seguro ? `Sí, borrar ${que}` : `Borrar ${que}`}
      onClick={async () => {
        if (!seguro) return setSeguro(true)
        setOcupado(true)
        await alBorrar()
        setOcupado(false)
        setSeguro(false)
      }}
    >
      {seguro ? 'Sí, borrar' : chico ? <Trash weight="bold" /> : <><Trash weight="fill" /> Borrar</>}
    </button>
  )
}

export function Paquete({ papel, espera }: { papel: NombrePapel; espera?: boolean }) {
  return (
    <span className={`paquete ${espera ? 'espera' : ''}`} style={{ ...estiloPapel(papel), '--cinta': PAPELES[papel].cinta } as CSSProperties} aria-hidden>
      <span className="cinta-v" /><span className="cinta-h" />
      <svg viewBox="0 0 120 80" fill={PAPELES[papel].cinta} stroke="#2B0A57" strokeWidth="4" strokeLinejoin="round">
        <path d="M58 44 34 78l-2-13-13 2Z M62 44l24 34 2-13 13 2Z" />
        <path d="M60 42C40 4 6 2 5 26s32 28 55 16Z M60 42c20-38 54-40 55-16S83 54 60 42Z" />
        <path d="M50 38C40 24 24 18 20 27M70 38c10-14 26-20 30-11" fill="none" strokeLinecap="round" />
        <rect x="48" y="30" width="24" height="24" rx="9" />
      </svg>
    </span>
  )
}

/** En la letra de los títulos la B parece un 8: "Bs" va siempre en la letra de texto. */
export function Monto({ de }: { de: number }) {
  return <span className="monto"><small>Bs</small>&nbsp;{bs(de).slice(3)}</span>
}

export function Vacio({ icono, titulo, children }: { icono: ReactNode; titulo: string; children?: ReactNode }) {
  return (
    <div className="vacio">
      <span className="icono">{icono}</span>
      <h2>{titulo}</h2>
      {children}
    </div>
  )
}
