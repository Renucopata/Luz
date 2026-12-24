'use client'
import { Gift, HandHeart, HouseSimple, MusicNotes, PaperPlaneTilt, Star, type Icon } from '@phosphor-icons/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useEstado } from '@/lib/cliente'
import { Entrada } from './Entrada'
import { c } from './ui'

type Destino = [ruta: string, nombre: string, icono: Icon, color: string]
const COMUNES: Destino[] = [
  ['/planes', 'Planes', PaperPlaneTilt, 'celeste'],
  ['/canciones', 'Canciones', MusicNotes, 'lima'],
]
const NAV: Record<'luz' | 'admin', Destino[]> = {
  luz: [['/', 'Inicio', HouseSimple, 'amarillo'], ['/deseos', 'Deseos', Star, 'rosa'], ['/regalos', 'Regalos', Gift, 'naranja'], ...COMUNES],
  admin: [['/regalar', 'Regalar', HandHeart, 'amarillo'], ['/deseos', 'Sus deseos', Star, 'rosa'], ...COMUNES],
}

const enRuta = (ruta: string, aqui: string) => (ruta === '/' ? aqui === '/' : aqui.startsWith(ruta))

export function Avisos() {
  const [aviso, setAviso] = useState<{ texto: string; n: number }>()
  const caja = useRef<HTMLDivElement>(null)
  // Como popover, el aviso se ve también encima de una ventana abierta.
  useEffect(() => {
    const e = caja.current
    if (!aviso || !e?.showPopover) return
    e.showPopover()
    return () => e.hidePopover()
  }, [aviso])
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const oir = (e: Event) => {
      setAviso({ texto: (e as CustomEvent<string>).detail, n: Date.now() })
      clearTimeout(t)
      t = setTimeout(() => setAviso(undefined), 4000)
    }
    window.addEventListener('aviso', oir)
    return () => { window.removeEventListener('aviso', oir); clearTimeout(t) }
  }, [])
  return <div role="status" ref={caja} popover="manual" className="avisos">{aviso && <p className="aviso" key={aviso.n}>{aviso.texto}</p>}</div>
}

export function Marco({ children }: { children: ReactNode }) {
  const aqui = usePathname()
  const { estado, error, sinSesion } = useEstado()
  const paraAdmin = aqui.startsWith('/regalar')

  if (sinSesion || (paraAdmin && estado?.rol === 'luz'))
    return <Entrada key={String(paraAdmin)} admin={paraAdmin} titulo={paraAdmin ? 'El lado secreto de los regalos' : 'Hola, Luz'} />

  const seccion = aqui.split('/')[aqui.startsWith('/planes') ? 2 : 1] || 'inicio'
  return (
    <div className="app" data-seccion={seccion}>
      {estado ? children : error ? <main className="espera-pagina"><p className="error">{error.message}</p></main> : <main className="hoja" aria-busy />}
      {estado && (
        <nav className="barra" aria-label="Secciones">
          {NAV[estado.rol].map(([ruta, nombre, Icono, color]) => (
            <Link key={ruta} href={ruta} aria-current={enRuta(ruta, aqui) ? 'page' : undefined} style={c(color)}>
              <span><Icono weight="fill" /></span>{nombre}
            </Link>
          ))}
        </nav>
      )}
      <Avisos />
    </div>
  )
}
