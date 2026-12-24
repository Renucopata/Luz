import 'server-only'
import type { Bd, DatosDeseo, Foto } from './almacen'
import { bd } from './bd'
import { aEnlace, aInstagram, aWhatsapp } from './reglas'
import { rolActual } from './sesion'
import type { Rol } from './tipos'

/** Un error que se le puede mostrar tal cual a la persona. */
export class Aviso extends Error {
  constructor(mensaje: string, public estado = 400) {
    super(mensaje)
  }
}

type Contexto<P> = { params: Promise<P> }
type Datos = Record<string, unknown>

/** Envuelve una ruta: revisa la sesión, lee el JSON y convierte los errores en respuestas. */
export function ruta<P = object>(
  quien: 'todos' | 'admin',
  fn: (x: { bd: Bd; rol: Rol; params: P; datos: Datos }) => Promise<unknown>,
) {
  return async (req: Request, ctx: Contexto<P>) => {
    try {
      const rol = await rolActual()
      if (!rol) throw new Aviso('Tu sesión terminó. Entra de nuevo.', 401)
      if (quien === 'admin' && rol !== 'admin') throw new Aviso('Esto es una sorpresa.', 403)
      const datos = req.method === 'GET' || req.method === 'DELETE' ? {} : ((await req.json().catch(() => ({}))) as Datos)
      const r = await fn({ bd: await bd(), rol, params: await ctx.params, datos })
      return r instanceof Response ? r : Response.json(r ?? { ok: true })
    } catch (e) {
      return responderError(e)
    }
  }
}

export function responderError(e: unknown) {
  if (e instanceof Aviso) return Response.json({ error: e.message }, { status: e.estado })
  console.error(e)
  return Response.json({ error: 'Algo falló de nuestro lado. Prueba otra vez en un momento.' }, { status: 500 })
}

export function texto(v: unknown, max = 200): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null
}

export function obligatorio(v: unknown, aviso: string, max = 200): string {
  const t = texto(v, max)
  if (!t) throw new Aviso(aviso)
  return t
}

function contacto(v: unknown, leer: (s: string) => string | null, aviso: string) {
  const t = texto(v, 2000)
  if (!t) return null
  const r = leer(t)
  if (!r) throw new Aviso(aviso)
  return r
}

export const enlace = (v: unknown) => contacto(v, aEnlace, 'Ese enlace no parece válido. Cópialo completo, por ejemplo: tienda.com/producto')

export function leerDeseo(d: Datos): DatosDeseo {
  const deseo = {
    titulo: obligatorio(d.titulo, 'Ponle un nombre a tu deseo.', 120),
    enlace: enlace(d.enlace),
    whatsapp: contacto(d.whatsapp, aWhatsapp, 'Ese número de WhatsApp no parece válido.'),
    instagram: contacto(d.instagram, aInstagram, 'Ese usuario de Instagram no parece válido.'),
    web: enlace(d.web),
    nota: texto(d.nota, 500),
    prioridad: d.prioridad as 1 | 2 | 3,
  }
  if (![1, 2, 3].includes(deseo.prioridad)) throw new Aviso('Elige una prioridad: 1, 2 o 3.')
  if (!deseo.enlace && !deseo.whatsapp && !deseo.instagram && !deseo.web)
    throw new Aviso('Agrega un enlace o un contacto para saber dónde encontrarlo.')
  return deseo
}

export function leerFotoSubida(v: unknown): Foto | null {
  if (typeof v !== 'string' || !v) return null
  const m = v.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
  if (!m) throw new Aviso('No pudimos leer esa foto. Prueba con otra.')
  const datos = new Uint8Array(Buffer.from(m[2], 'base64'))
  if (datos.length > 3_000_000) throw new Aviso('Esa foto pesa demasiado. Prueba con otra.')
  return { mime: m[1], datos }
}
