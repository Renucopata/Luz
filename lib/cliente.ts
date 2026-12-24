'use client'
import { useEffect, useState } from 'react'
import useSWR, { mutate } from 'swr'
import type { Estado } from './tipos'

export class ErrorApi extends Error {
  constructor(mensaje: string, public estado: number) {
    super(mensaje)
  }
}

export async function pedir<T = unknown>(url: string, metodo = 'GET', datos?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(url, {
      method: metodo,
      ...(datos !== undefined && { body: JSON.stringify(datos), headers: { 'Content-Type': 'application/json' } }),
    })
  } catch {
    throw new ErrorApi('No hay conexión. Revisa tu internet y prueba otra vez.', 0)
  }
  const cuerpo = await r.json().catch(() => null)
  if (!r.ok) throw new ErrorApi(cuerpo?.error ?? 'Algo falló. Prueba otra vez.', r.status)
  return cuerpo as T
}

const CLAVE = '/api/estado'
let desfase = 0

export function useEstado() {
  const { data, error } = useSWR<Estado, ErrorApi>(
    CLAVE,
    async (u: string) => {
      const e = await pedir<Estado>(u)
      desfase = Date.parse(e.ahora) - Date.now()
      return e
    },
    { refreshInterval: 20000, shouldRetryOnError: (e) => (e as ErrorApi).estado !== 401, errorRetryInterval: 4000 },
  )
  // Sin sesión no se muestra nada guardado de antes.
  const sinSesion = error?.estado === 401
  return { estado: sinSesion ? undefined : data, error, sinSesion }
}

export const recargar = () => mutate(CLAVE)

/** La hora del servidor, para que cambiar el reloj del teléfono no adelante un regalo. */
export const ahoraServidor = () => Date.now() + desfase

export function useAhora(cada = 1000) {
  const [t, setT] = useState(ahoraServidor)
  useEffect(() => {
    setT(ahoraServidor())
    const i = setInterval(() => setT(ahoraServidor()), cada)
    return () => clearInterval(i)
  }, [cada])
  return t
}

export function avisar(mensaje: string) {
  window.dispatchEvent(new CustomEvent('aviso', { detail: mensaje }))
}

/** Ejecuta una acción y refresca. Si falla, muestra el motivo. */
export async function hacer(url: string, metodo: string, datos?: unknown, exito?: string) {
  try {
    await pedir(url, metodo, datos)
    await recargar()
    if (exito) avisar(exito)
    return true
  } catch (e) {
    avisar((e as Error).message)
    return false
  }
}

const dia = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'long' })
const hora = new Intl.DateTimeFormat('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false })
export const fechaCorta = (iso: string) => dia.format(new Date(iso))
export const fechaHora = (iso: string) => `${dia.format(new Date(iso))} a las ${hora.format(new Date(iso))}`
