'use client'
import { CalendarHeart, FilmSlate, MapPin, MusicNotes, Plus, type Icon } from '@phosphor-icons/react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { hacer, useEstado } from '@/lib/cliente'
import type { NombrePapel } from '@/lib/papeles'
import type { TipoLista } from '@/lib/tipos'
import { Borrar, c, Cabecera, TURNO, Vacio, Ventana } from './ui'

type Conf = { titulo: string; pestana: string; agregar: string; ejemplo: string; vacio: string; pista: string; papel: NombrePapel; icono: Icon }

export const LISTAS: Record<TipoLista, Conf> = {
  pelicula: { titulo: 'Para ver juntos', pestana: 'Pelis', agregar: 'Agregar peli o serie', ejemplo: 'La La Land', vacio: '¿Qué vemos primero?', pista: 'Agrega una peli o serie para la próxima noche de mantita.', papel: 'estrellas', icono: FilmSlate },
  lugar: { titulo: 'Para ir juntos', pestana: 'Lugares', agregar: 'Agregar lugar', ejemplo: 'Salar de Uyuni', vacio: '¿A dónde vamos?', pista: 'Un café, un país o el parque de la esquina: todo cuenta.', papel: 'confeti', icono: MapPin },
  evento: { titulo: 'Eventos juntos', pestana: 'Eventos', agregar: 'Agregar evento', ejemplo: 'Concierto en el teatro', vacio: '¿A qué evento vamos?', pista: 'Conciertos, ferias, obras: guarda el enlace para no perderlo.', papel: 'serpentina', icono: CalendarHeart },
  cancion: { titulo: 'Nuestras canciones', pestana: 'Canciones', agregar: 'Agregar canción', ejemplo: 'La que bailamos en la cocina', vacio: 'Falta la primera canción', pista: 'Pega un enlace de Spotify, YouTube o de donde sea.', papel: 'zigzag', icono: MusicNotes },
}
const PLANES: TipoLista[] = ['pelicula', 'lugar', 'evento']

function Agregar({ tipo, cerrar }: { tipo: TipoLista; cerrar: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const cancion = tipo === 'cancion'
  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    setOcupado(true)
    if (await hacer('/api/items', 'POST', { ...f, tipo }, 'Agregado a la lista')) cerrar()
    else setOcupado(false)
  }
  const titulo = (
    <label className="campo" key="t">
      <span>Título {cancion && <small>opcional: si es de Spotify o YouTube, lo ponemos solo</small>}</span>
      <input name="titulo" required={!cancion} maxLength={160} autoComplete="off" placeholder={LISTAS[tipo].ejemplo} />
    </label>
  )
  const enlace = (
    <label className="campo" key="e">
      <span>Enlace {!cancion && <small>opcional</small>}</span>
      <input name="enlace" required={cancion} inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="Pega el enlace aquí" />
    </label>
  )
  return (
    <Ventana titulo={LISTAS[tipo].agregar} cerrar={cerrar}>
      <form className="pila" onSubmit={guardar}>
        {cancion ? [enlace, titulo] : [titulo, enlace]}
        <button className="boton ancho" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Agregar a la lista'}</button>
      </form>
    </Ventana>
  )
}

export function Lista({ tipo }: { tipo: TipoLista }) {
  const { estado } = useEstado()
  const [agregando, setAgregando] = useState(false)
  if (!estado) return null
  const conf = LISTAS[tipo]
  const Icono = conf.icono
  const items = estado.items.filter((i) => i.tipo === tipo)
  return (
    <>
      <Cabecera papel={conf.papel} titulo={conf.titulo} />
      <main className="hoja pila" style={{ alignContent: 'start' }}>
        {tipo !== 'cancion' && (
          <nav className="fichas" aria-label="Tipo de plan">
            {PLANES.map((p) => {
              const I = LISTAS[p].icono
              return <Link key={p} className="ficha" href={`/planes/${p}`} replace aria-current={p === tipo ? 'page' : undefined}><I weight="fill" />{LISTAS[p].pestana}</Link>
            })}
          </nav>
        )}
        <button type="button" className="boton ancho" onClick={() => setAgregando(true)}><Plus weight="bold" />{conf.agregar}</button>
        {!items.length && <Vacio icono={<Icono weight="fill" />} titulo={conf.vacio}><p>{conf.pista}</p></Vacio>}
        <ul className="lista">
          {items.map((i, n) => {
            const [color, oscuro] = TURNO[(items.length - 1 - n) % TURNO.length]
            const dentro = (
              <>
                {i.portada ? <img className="marca" src={i.portada} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="marca"><Icono weight="fill" /></span>}
                <span style={{ minWidth: 0 }}>{i.titulo}{i.enlace && <small>{new URL(i.enlace).hostname.replace(/^www\./, '')}</small>}</span>
              </>
            )
            return (
              <li key={i.id} className={`renglon ${oscuro ? 'oscuro' : ''}`} style={c(color)}>
                {i.enlace ? <a className="principal" href={i.enlace} target="_blank" rel="noreferrer">{dentro}</a> : <div className="principal">{dentro}</div>}
                <Borrar chico que={i.titulo} alBorrar={() => hacer(`/api/items/${i.id}`, 'DELETE')} />
              </li>
            )
          })}
        </ul>
      </main>
      {agregando && <Agregar tipo={tipo} cerrar={() => setAgregando(false)} />}
    </>
  )
}
