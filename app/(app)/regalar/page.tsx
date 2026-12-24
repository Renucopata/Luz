'use client'
import { CopySimple, DownloadSimple, Gift, Play, Plus, QrCode, ShareNetwork, WhatsappLogo } from '@phosphor-icons/react'
import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { Cupon } from '@/components/Regalos'
import { Borrar, c, Cabecera, Vacio, Ventana } from '@/components/ui'
import { CATEGORIAS } from '@/lib/categorias'
import { avisar, fechaHora, hacer, pedir, recargar, useAhora, useEstado } from '@/lib/cliente'
import { dibujarTarjetaQr } from '@/lib/lienzo'
import { papelDeId } from '@/lib/papeles'
import { aCentavos, estadoRegalo, type EstadoRegalo } from '@/lib/reglas'
import type { Regalo } from '@/lib/tipos'

const SELLO: Record<EstadoRegalo, [string, string]> = {
  programado: ['Programado', 'celeste'], listo: ['Sin abrir', 'amarillo'], activo: ['Abierto', 'verde'], agotado: ['Gastado', 'lima'], vencido: ['Vencido', 'naranja'],
}

function Crear({ cerrar, creado }: { cerrar: () => void; creado: (id: string) => void }) {
  const [cat, setCat] = useState('ropa')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const monto = aCentavos(f.monto)
    if (!monto) return setError('Escribe el monto en números, por ejemplo 500.')
    setOcupado(true)
    setError('')
    try {
      const r = await pedir<Regalo>('/api/regalos', 'POST', {
        categoria: cat,
        titulo: f.titulo?.trim() || CATEGORIAS[cat].nombre,
        mensaje: f.mensaje,
        monto,
        // Las fechas se escriben en la hora de este teléfono y se guardan en UTC.
        abreEn: f.abre ? new Date(f.abre).toISOString() : null,
        venceEn: f.vence ? new Date(`${f.vence}T23:59:59`).toISOString() : null,
      })
      await recargar()
      creado(r.id)
    } catch (x) {
      setError((x as Error).message)
      setOcupado(false)
    }
  }

  return (
    <Ventana titulo="Nuevo regalo" cerrar={cerrar}>
      <form className="pila" onSubmit={guardar}>
        <fieldset>
          <legend>¿Para qué es?</legend>
          <div className="categorias">
            {Object.entries(CATEGORIAS).map(([k, { nombre, icono: I }]) => (
              <label key={k}><input type="radio" name="categoria" className="oculto" checked={cat === k} onChange={() => setCat(k)} /><I weight="fill" />{nombre}</label>
            ))}
          </div>
        </fieldset>
        <label className="campo"><span>Monto en Bs</span><input name="monto" required inputMode="decimal" autoComplete="off" placeholder="500" /></label>
        <label className="campo">
          <span>Nombre del cupón {cat !== 'otro' && <small>opcional</small>}</span>
          <input name="titulo" key={cat} required={cat === 'otro'} maxLength={60} autoComplete="off" placeholder={cat === 'otro' ? 'Lo que se te ocurra' : CATEGORIAS[cat].nombre} />
        </label>
        <label className="campo"><span>Mensaje para Luz <small>opcional</small></span><textarea name="mensaje" maxLength={400} placeholder="Lo lee al abrir el regalo" /></label>
        <label className="campo"><span>¿Desde cuándo se puede abrir? <small>vacío: desde ya</small></span><input name="abre" type="datetime-local" /></label>
        <label className="campo"><span>¿Hasta qué día vale? <small>vacío: no vence</small></span><input name="vence" type="date" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton ancho" disabled={ocupado}><Gift weight="fill" />{ocupado ? 'Envolviendo…' : 'Envolver regalo'}</button>
      </form>
    </Ventana>
  )
}

function Compartir({ r, sitio, ahora, cerrar }: { r: Regalo; sitio: string | null; ahora: number; cerrar: () => void }) {
  const [img, setImg] = useState<{ url: string; archivo: File }>()
  const base = sitio ?? location.origin
  const enlace = `${base}/r/${r.id}`
  const pie = r.abreEn && Date.parse(r.abreEn) > ahora ? `Se abre el ${fechaHora(r.abreEn)}` : null
  const estado = estadoRegalo(r, ahora)

  useEffect(() => {
    let vivo = true, url = ''
    dibujarTarjetaQr(papelDeId(r.id), `${enlace}?qr=${r.clave}`, pie)
      .then((b) => {
        if (!vivo) return
        url = URL.createObjectURL(b)
        setImg({ url, archivo: new File([b], 'regalo-para-luz.png', { type: 'image/png' }) })
      })
      .catch(() => avisar('No se pudo dibujar el QR. Cierra y abre otra vez.'))
    return () => { vivo = false; URL.revokeObjectURL(url) }
  }, [r.id, r.clave, enlace, pie])

  const mensaje = `Luz, tienes un regalo esperándote 🎁\n${enlace}\n${pie ? `${pie}. ` : ''}Entra con nuestra fecha y la palabra clave.`
  const puede = !!img && !!navigator.canShare?.({ files: [img.archivo] })

  async function compartirQr() {
    try {
      await navigator.share({ files: [img!.archivo] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') avisar('Tu teléfono no dejó compartirlo. Descarga el QR y mándalo desde la galería.')
    }
  }

  return (
    <Ventana titulo={r.titulo} monto={r.monto} cerrar={cerrar}>
      <span className="sello" style={c(SELLO[estado][1])}>{SELLO[estado][0]}</span>
      {!r.abiertoEn && estado !== 'vencido' && (
        <>
          {img ? <img className="qr" src={img.url} alt="Tarjeta con el código QR del regalo" /> : <div className="qr" aria-busy />}
          <div className="pila">
            {puede && <button type="button" className="boton wsp ancho" onClick={compartirQr}><ShareNetwork weight="fill" />Enviar el QR</button>}
            <a className="boton wsp ancho" href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noreferrer"><WhatsappLogo weight="fill" />Enviar el enlace por WhatsApp</a>
            {img && <a className="boton amarillo ancho" href={img.url} download="regalo-para-luz.png"><DownloadSimple weight="bold" />Descargar el QR</a>}
            <button type="button" className="boton amarillo ancho" onClick={() => navigator.clipboard.writeText(enlace).then(() => avisar('Enlace copiado'), () => avisar(enlace))}><CopySimple weight="bold" />Copiar el enlace</button>
          </div>
          <p>El QR abre el regalo directo. El enlace pide nuestra fecha y la palabra clave.</p>
        </>
      )}
      <div className="pila">
        {r.abiertoEn && <Link className="boton ancho" href={`/regalos/${r.id}`}>Ver en qué lo gastó</Link>}
        <Link className="boton ancho" href={`/r/${r.id}`}><Play weight="fill" />Probar la animación</Link>
        <Borrar que={r.titulo} alBorrar={async () => { if (await hacer(`/api/regalos/${r.id}`, 'DELETE', undefined, 'Regalo borrado')) cerrar() }} />
      </div>
    </Ventana>
  )
}

export default function Regalar() {
  const { estado } = useEstado()
  const ahora = useAhora(5000)
  const [abierto, setAbierto] = useState<string>()
  if (!estado || estado.rol !== 'admin') return null
  const regalos = estado.regalos as Regalo[]
  const elegido = regalos.find((r) => r.id === abierto)
  const cerrar = () => setAbierto(undefined)
  return (
    <>
      <Cabecera papel="rombos" titulo="Regalos para Luz" />
      <main className="hoja pila" style={{ alignContent: 'start' }}>
        <button type="button" className="boton ancho" onClick={() => setAbierto('nuevo')}><Plus weight="bold" />Crear un regalo</button>
        {!regalos.length && <Vacio icono={<Gift weight="fill" />} titulo="Todavía no envolviste nada"><p>Crea un cupón y mándale el QR por WhatsApp.</p></Vacio>}
        {regalos.map((r) => {
          const e = estadoRegalo(r, ahora)
          return (
            <button key={r.id} type="button" style={{ padding: 0, textAlign: 'left' }} onClick={() => setAbierto(r.id)}>
              <Cupon r={r} ahora={ahora} admin chico>
                <div className="fila entre" style={{ marginTop: '0.6rem' }}>
                  <span className="sello" style={c(SELLO[e][1])}>{SELLO[e][0]}</span>
                  {e === 'programado' && <small>{fechaHora(r.abreEn!)}</small>}
                  {(e === 'listo' || e === 'programado') && <QrCode size={28} weight="bold" aria-label="Ver QR" />}
                </div>
              </Cupon>
            </button>
          )
        })}
      </main>
      {abierto === 'nuevo' && <Crear cerrar={cerrar} creado={setAbierto} />}
      {elegido && <Compartir r={elegido} sitio={estado.sitio} ahora={ahora} cerrar={cerrar} />}
    </>
  )
}
