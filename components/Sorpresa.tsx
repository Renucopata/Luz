'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { fechaCorta, fechaHora, pedir, recargar, useAhora, useEstado } from '@/lib/cliente'
import { estiloPapel, papelDeId } from '@/lib/papeles'
import { estadoRegalo } from '@/lib/reglas'
import { Apertura } from './Apertura'
import { Entrada } from './Entrada'
import { Avisos } from './Marco'
import { partes } from './Regalos'
import { c, Paquete } from './ui'

function CuentaAtras({ hasta, ahora }: { hasta: string; ahora: number }) {
  const { d, h, m, s } = partes(hasta, ahora)
  const trozos: [number, string, string][] = [[d, 'días', 'rosa'], [h, 'horas', 'amarillo'], [m, 'min', 'celeste'], [s, 'seg', 'lima']]
  return (
    <div className="cuenta-atras" role="timer">
      {trozos.filter(([n, t]) => t !== 'días' || n > 0).map(([n, t, color]) => <span key={t} style={c(color)}><b>{String(n).padStart(2, '0')}</b>{t}</span>)}
    </div>
  )
}

/** Donde aterrizan el QR y el enlace: entra, espera la hora y abre el regalo. */
export function Sorpresa({ id, clave }: { id: string; clave?: string }) {
  const router = useRouter()
  const { estado, error, sinSesion } = useEstado()
  const ahora = useAhora()
  const [entrando, setEntrando] = useState(!!clave)
  const [enEscena, setEnEscena] = useState(false)
  const probado = useRef(false)

  useEffect(() => {
    if (!clave || probado.current) return
    probado.current = true
    pedir('/api/entrar', 'POST', { regalo: id, clave })
      .catch(() => {}) // Si el QR falla, queda la entrada con PIN.
      .then(recargar)
      .finally(() => {
        history.replaceState(null, '', `/r/${id}`)
        setEntrando(false)
      })
  }, [clave, id])

  const r = estado?.regalos.find((x) => x.id === id)
  const admin = estado?.rol === 'admin'
  const fase = r && estadoRegalo(r, ahora)
  const yaAbierto = !!r && !r.cerrado && !!r.abiertoEn && !admin
  const abrible = !!r && !entrando && (admin || fase === 'listo')

  // Una vez en escena, los refrescos de datos no interrumpen la animación.
  useEffect(() => { if (abrible) setEnEscena(true) }, [abrible])
  useEffect(() => { if (yaAbierto && !enEscena) router.replace(`/regalos/${id}`) }, [yaAbierto, enEscena, id, router])

  const papel = papelDeId(id)
  if (enEscena) return <><Apertura id={id} papel={papel} admin={admin} /><Avisos /></>
  if (sinSesion && !entrando) return <Entrada titulo="Luz, tienes un regalo" />
  if (entrando || (!estado && !error) || yaAbierto || abrible) return <main className="espera-pagina" style={estiloPapel(papel)} aria-busy />

  const inicio = <Link className="boton ancho" href="/">Ir al inicio</Link>
  return (
    <main className="espera-pagina" style={estiloPapel(papel)}>
      <Paquete papel={papel} espera />
      <div className="panel">
        {!r ? (
          <><h1>{estado ? 'Este regalo ya no existe' : 'No pudimos cargar tu regalo'}</h1>{!estado && <p>{error?.message}</p>}{inicio}</>
        ) : fase === 'programado' ? (
          <>
            <h1>Paciencia, Luz: ya casi</h1>
            <CuentaAtras hasta={r.abreEn!} ahora={ahora} />
            <p>Se abre el {fechaHora(r.abreEn!)}.</p>
            {inicio}
          </>
        ) : (
          <><h1>Este regalo venció</h1><p>Se podía abrir hasta el {fechaCorta(r.venceEn!)}.</p>{inicio}</>
        )}
      </div>
    </main>
  )
}
