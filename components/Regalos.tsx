'use client'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { fechaCorta } from '@/lib/cliente'
import { categoria } from '@/lib/categorias'
import { estiloPapel, PAPELES } from '@/lib/papeles'
import { bs, vencido } from '@/lib/reglas'
import type { Regalo } from '@/lib/tipos'
import { Monto } from './ui'

export function partes(hasta: string, ahora: number) {
  const s = Math.max(0, Math.ceil((Date.parse(hasta) - ahora) / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }
}

export function Falta({ hasta, ahora }: { hasta: string; ahora: number }) {
  const { d, h, m, s } = partes(hasta, ahora)
  return <>{d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min ${s} s`}</>
}

export function Cupon({ r, ahora, admin, chico, href, children }: { r: Regalo; ahora: number; admin?: boolean; chico?: boolean; href?: string; children?: ReactNode }) {
  const { icono: Icono, papel } = categoria(r.categoria)
  const queda = r.monto - r.gastado
  const vence = r.venceEn && (vencido(r, ahora) ? `Venció el ${fechaCorta(r.venceEn)}` : `Vence el ${fechaCorta(r.venceEn)}`)
  const cuerpo = (
    <>
      <div className="arriba" style={estiloPapel(papel)}><h2><Icono weight="fill" />{r.titulo}</h2></div>
      <div className="abajo">
        <p>{admin ? (r.gastado ? 'Le quedan' : 'Vale') : r.gastado ? 'Te quedan' : 'Tienes'}</p>
        <p className="cifra"><Monto de={queda} /></p>
        {r.gastado > 0 && (
          <>
            <div className="medidor"><i style={{ width: `${(queda / r.monto) * 100}%`, background: PAPELES[papel].fondo }} /></div>
            <p>{admin ? 'Gastó' : 'Gastaste'} {bs(r.gastado)} de {bs(r.monto)}</p>
          </>
        )}
        {vence && <p className="suave">{vence}</p>}
        {children}
      </div>
    </>
  )
  const clase = `cupon ${chico ? 'chico' : ''} ${queda === 0 || vencido(r, ahora) ? 'gastado' : ''}`
  return href ? <Link className={clase} href={href}>{cuerpo}</Link> : <article className={clase}>{cuerpo}</article>
}
