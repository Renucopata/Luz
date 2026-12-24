'use client'
import { ArrowSquareOut, Camera, Check, Globe, InstagramLogo, PencilSimple, Plus, Star, WhatsappLogo } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Borrar, c, Cabecera, Vacio, Ventana } from '@/components/ui'
import { avisar, hacer, pedir, recargar, useEstado } from '@/lib/cliente'
import { prepararFoto } from '@/lib/foto'
import type { Deseo } from '@/lib/tipos'

const COLOR = { 1: 'rosa', 2: 'naranja', 3: 'celeste' } as const
const SIGNIFICA = { 1: 'Lo quiero ya', 2: 'Me encanta', 3: 'Algún día' } as const
const NIVELES = [1, 2, 3] as const

const PICOS = Array.from({ length: 24 }, (_, i) => {
  const a = (i * Math.PI) / 12, r = i % 2 ? 40 : 49
  return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`
}).join(' ')

function Prioridad({ n }: { n: 1 | 2 | 3 }) {
  return (
    <span className="prioridad">
      <svg viewBox="0 0 100 100" aria-hidden><polygon points={PICOS} fill="#FFCB1F" stroke="#FFCB1F" strokeWidth="4" strokeLinejoin="round" /></svg>
      <b><span className="oculto">Prioridad </span>{n}</b>
    </span>
  )
}

const marcar = (d: Deseo) =>
  hacer(`/api/deseos/${d.id}`, 'PATCH', { regalado: !d.regaladoEn }, d.regaladoEn ? 'De vuelta en la lista' : '¡Deseo cumplido!')

function Tarjeta({ d, ver }: { d: Deseo; ver: () => void }) {
  return (
    <li className={`deseo ${d.regaladoEn ? 'regalado' : ''}`} style={c(COLOR[d.prioridad])}>
      <button type="button" className="abrir" onClick={ver}>
        <img src={`/api/fotos/${d.fotoId}`} alt="" loading="lazy" />
        <span className="nombre">{d.titulo}</span>
      </button>
      <Prioridad n={d.prioridad} />
      <button type="button" className="redondo check" aria-pressed={!!d.regaladoEn} aria-label={`Ya me regalaron: ${d.titulo}`} onClick={() => marcar(d)}>
        <Check weight="bold" />
      </button>
    </li>
  )
}

function Formulario({ deseo, cerrar }: { deseo?: Deseo; cerrar: () => void }) {
  const [foto, setFoto] = useState<string>()
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const vista = foto ?? (deseo && `/api/fotos/${deseo.fotoId}`)

  async function elegir(archivo?: File) {
    if (!archivo) return
    try {
      setFoto(await prepararFoto(archivo))
      setError('')
    } catch (x) {
      setError((x as Error).message)
    }
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (!vista) return setError('Falta la foto de lo que quieres.')
    setOcupado(true)
    setError('')
    try {
      await pedir(deseo ? `/api/deseos/${deseo.id}` : '/api/deseos', deseo ? 'PATCH' : 'POST', { ...f, prioridad: Number(f.prioridad), foto })
      await recargar()
      avisar(deseo ? 'Cambios guardados' : 'Deseo agregado')
      cerrar()
    } catch (x) {
      setError((x as Error).message)
      setOcupado(false)
    }
  }

  return (
    <Ventana titulo={deseo ? 'Editar deseo' : 'Nuevo deseo'} cerrar={cerrar}>
      <form className="pila" onSubmit={guardar}>
        <label className={`foto-campo ${vista ? 'con' : ''}`}>
          <input type="file" accept="image/*" className="oculto" onChange={(e) => elegir(e.target.files?.[0])} />
          {vista && <img src={vista} alt="La foto elegida" />}
          <span>{!vista && <Camera weight="fill" />}{vista ? 'Cambiar foto' : 'Sube una foto o captura'}</span>
        </label>
        <label className="campo"><span>¿Qué es?</span><input name="titulo" required maxLength={120} defaultValue={deseo?.titulo} placeholder="Vestido rojo de lunares" /></label>
        <fieldset>
          <legend>¿Cuánto lo quieres?</legend>
          <div className="numeros">
            {NIVELES.map((n) => (
              <label key={n} style={c(COLOR[n])}>
                <input type="radio" name="prioridad" value={n} className="oculto" defaultChecked={(deseo?.prioridad ?? 1) === n} />
                <b>{n}</b>{SIGNIFICA[n]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="campo">
          <span>Enlace <small>donde lo viste</small></span>
          <input name="enlace" inputMode="url" autoCapitalize="none" defaultValue={deseo?.enlace ?? ''} placeholder="Pega el enlace aquí" />
        </label>
        <h3>Contacto de la tienda</h3>
        <label className="campo"><span>WhatsApp</span><input name="whatsapp" type="tel" defaultValue={deseo?.whatsapp ?? ''} placeholder="700 12345" /></label>
        <label className="campo"><span>Instagram</span><input name="instagram" autoCapitalize="none" defaultValue={deseo?.instagram ?? ''} placeholder="@latienda" /></label>
        <label className="campo"><span>Página web</span><input name="web" inputMode="url" autoCapitalize="none" defaultValue={deseo?.web ?? ''} placeholder="latienda.com" /></label>
        <label className="campo"><span>Detalles <small>talla, color, lo que ayude</small></span><textarea name="nota" maxLength={500} defaultValue={deseo?.nota ?? ''} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton ancho" disabled={ocupado}>{ocupado ? 'Guardando…' : deseo ? 'Guardar cambios' : 'Agregar deseo'}</button>
      </form>
    </Ventana>
  )
}

function Detalle({ d, luz, cerrar, editar }: { d: Deseo; luz: boolean; cerrar: () => void; editar: () => void }) {
  const fuera = { target: '_blank', rel: 'noreferrer' }
  return (
    <Ventana titulo={d.titulo} cerrar={cerrar}>
      <img className="foto-grande" src={`/api/fotos/${d.fotoId}`} alt={d.titulo} />
      <span className="sello" style={c(COLOR[d.prioridad])}>Prioridad {d.prioridad}: {SIGNIFICA[d.prioridad].toLowerCase()}</span>
      {d.nota && <p style={{ whiteSpace: 'pre-line' }}>{d.nota}</p>}
      <div className="pila">
        {d.enlace && <a className="boton amarillo" href={d.enlace} {...fuera}><ArrowSquareOut weight="bold" />Ver dónde está</a>}
        {d.whatsapp && <a className="boton wsp" href={`https://wa.me/${d.whatsapp}`} {...fuera}><WhatsappLogo weight="fill" />Escribir a la tienda</a>}
        {d.instagram && <a className="boton amarillo" style={{ background: 'var(--rosa)' }} href={`https://instagram.com/${d.instagram}`} {...fuera}><InstagramLogo weight="bold" />@{d.instagram}</a>}
        {d.web && <a className="boton amarillo" style={{ background: 'var(--celeste)' }} href={d.web} {...fuera}><Globe weight="bold" />Página web</a>}
      </div>
      <div className="pila">
        <button type="button" className="boton ancho" onClick={async () => { if (await marcar(d)) cerrar() }}>
          <Check weight="bold" />{d.regaladoEn ? 'Todavía no lo tengo' : luz ? 'Ya me lo regalaron' : 'Ya se lo regalé'}
        </button>
        {luz && (
          <>
            <button type="button" className="boton ancho" style={{ background: '#f1eafd', color: 'inherit' }} onClick={editar}><PencilSimple weight="fill" />Editar</button>
            <Borrar que={d.titulo} alBorrar={async () => { if (await hacer(`/api/deseos/${d.id}`, 'DELETE', undefined, 'Deseo borrado')) cerrar() }} />
          </>
        )}
      </div>
    </Ventana>
  )
}

export default function Deseos() {
  const { estado } = useEstado()
  const [orden, setOrden] = useState<'prioridad' | 'nuevos'>('prioridad')
  const [abierto, setAbierto] = useState<{ que: 'nuevo' } | { que: 'ver' | 'editar'; id: string }>()
  if (!estado) return null
  const luz = estado.rol === 'luz'
  const lista = [...estado.deseos].sort((a, b) => (orden === 'prioridad' && a.prioridad - b.prioridad) || b.creadoEn.localeCompare(a.creadoEn))
  const faltan = lista.filter((d) => !d.regaladoEn)
  const dados = lista.filter((d) => d.regaladoEn)
  const elegido = abierto && abierto.que !== 'nuevo' ? lista.find((d) => d.id === abierto.id) : undefined
  const cerrar = () => setAbierto(undefined)
  const tarjetas = (ds: Deseo[]) => <ul className="deseos">{ds.map((d) => <Tarjeta key={d.id} d={d} ver={() => setAbierto({ que: 'ver', id: d.id })} />)}</ul>

  return (
    <>
      <Cabecera papel="flores" titulo={luz ? 'Mis deseos' : 'Los deseos de Luz'} />
      <main className="hoja pila" style={{ alignContent: 'start' }}>
        {luz && <button type="button" className="boton ancho" onClick={() => setAbierto({ que: 'nuevo' })}><Plus weight="bold" />Pedir un deseo</button>}
        {lista.length > 1 && (
          <div className="fichas" role="group" aria-label="Ordenar">
            <button type="button" className="ficha" aria-pressed={orden === 'prioridad'} onClick={() => setOrden('prioridad')}>Por prioridad</button>
            <button type="button" className="ficha" aria-pressed={orden === 'nuevos'} onClick={() => setOrden('nuevos')}>Más nuevos</button>
          </div>
        )}
        {faltan.length ? tarjetas(faltan) : (
          <Vacio icono={<Star weight="fill" />} titulo={dados.length ? 'Todos los deseos cumplidos' : luz ? 'Tu lista está esperando' : 'Luz todavía no pidió nada'}>
            {luz && <p>Sube una foto y el enlace de algo que te encante.</p>}
          </Vacio>
        )}
        {dados.length > 0 && <><h2 className="titulo-grupo">Ya regalados</h2>{tarjetas(dados)}</>}
      </main>
      {abierto?.que === 'nuevo' && <Formulario cerrar={cerrar} />}
      {abierto?.que === 'editar' && elegido && <Formulario deseo={elegido} cerrar={cerrar} />}
      {abierto?.que === 'ver' && elegido && <Detalle d={elegido} luz={luz} cerrar={cerrar} editar={() => setAbierto({ que: 'editar', id: elegido.id })} />}
    </>
  )
}
