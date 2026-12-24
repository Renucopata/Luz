'use client'
import { CalendarHeart, FilmSlate, MapPin, MusicNotes, Star, Ticket } from '@phosphor-icons/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Falta } from '@/components/Regalos'
import { c, Cabecera, Monto, Paquete } from '@/components/ui'
import { useAhora, useEstado } from '@/lib/cliente'
import { papelDeId } from '@/lib/papeles'
import { estadoRegalo } from '@/lib/reglas'

export default function Inicio() {
  const { estado } = useEstado()
  const router = useRouter()
  const ahora = useAhora()
  const admin = estado?.rol === 'admin'
  useEffect(() => { if (admin) router.replace('/regalar') }, [admin, router])
  if (!estado || admin) return null

  const con = (e: string) => estado.regalos.filter((r) => estadoRegalo(r, ahora) === e)
  const listos = con('listo')
  const proximo = con('programado').sort((a, b) => a.abreEn!.localeCompare(b.abreEn!))[0]
  const saldo = con('activo').reduce((s, r) => s + (r.cerrado ? 0 : r.monto - r.gastado), 0)
  const deseos = estado.deseos.filter((d) => !d.regaladoEn)
  const cuantos = (t: string) => estado.items.filter((i) => i.tipo === t).length

  return (
    <>
      <Cabecera papel="aguayo" titulo="Bienvenida Luz, ¿qué deseas hoy?" grande />
      <main className="hoja">
        {listos[0] ? (
          <Link className="pendiente" href={`/r/${listos[0].id}`}>
            <Paquete papel={papelDeId(listos[0].id)} espera />
            <div>
              <h2>{listos.length > 1 ? `Tienes ${listos.length} regalos por abrir` : 'Tienes un regalo por abrir'}</h2>
              <p className="cuenta">Tócalo para abrirlo</p>
            </div>
          </Link>
        ) : proximo && (
          <Link className="pendiente" href={`/r/${proximo.id}`}>
            <Paquete papel={papelDeId(proximo.id)} />
            <div>
              <h2>Viene un regalo en camino</h2>
              <p className="cuenta">Se abre en <Falta hasta={proximo.abreEn!} ahora={ahora} /></p>
            </div>
          </Link>
        )}
        <div className="mosaico">
          <Link className="tesela larga" href="/deseos" style={c('rosa', 'amarillo')}>
            {deseos.length ? (
              <span className="fotos">{deseos.slice(0, 3).map((d) => <img key={d.id} src={`/api/fotos/${d.fotoId}`} alt="" />)}</span>
            ) : <Star weight="fill" className="icono" />}
            <h2>Mis deseos</h2>
            <p>{deseos.length ? `${deseos.length} por cumplir` : 'Pide lo que quieras'}</p>
          </Link>
          <Link className="tesela larga sobre-oscuro" href="/regalos" style={c('violeta', 'lima')}>
            <Ticket weight="fill" className="icono" />
            <h2>{saldo ? <>Te quedan <Monto de={saldo} /></> : 'Mis regalos'}</h2>
            <p>{saldo ? 'para gastar en tus cupones' : 'Aquí viven tus cupones'}</p>
          </Link>
          <Link className="tesela sobre-oscuro" href="/planes/pelicula" style={c('azul', 'celeste')}>
            <FilmSlate weight="fill" className="icono" /><h2>Pelis y series</h2><p>{cuantos('pelicula')} por ver</p>
          </Link>
          <Link className="tesela" href="/planes/lugar" style={c('verde', 'amarillo')}>
            <MapPin weight="fill" className="icono" /><h2>Lugares</h2><p>{cuantos('lugar')} por visitar</p>
          </Link>
          <Link className="tesela" href="/planes/evento" style={c('naranja', 'rosa')}>
            <CalendarHeart weight="fill" className="icono" /><h2>Eventos</h2><p>{cuantos('evento')} para ir</p>
          </Link>
          <Link className="tesela" href="/canciones" style={c('lima', 'verde')}>
            <MusicNotes weight="fill" className="icono" /><h2>Canciones</h2><p>{cuantos('cancion')} guardadas</p>
          </Link>
        </div>
      </main>
    </>
  )
}
