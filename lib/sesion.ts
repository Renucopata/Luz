import 'server-only'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { normalizar } from './reglas'
import type { Rol } from './tipos'

const COOKIE = 'lo-quiero'
const PIN_LUZ = process.env.LUZ_PIN || '20102026'
const PALABRA_LUZ = process.env.LUZ_PALABRA || 'demasiadisimo'

const huella = (s: string) => createHash('sha256').update(s).digest()
const iguales = (a: string, b: string) => timingSafeEqual(huella(a), huella(b))

const firma = (rol: string) =>
  createHmac('sha256', `${process.env.DATABASE_URL ?? 'local'}|${process.env.ADMIN_PIN ?? ''}`).update(rol).digest('base64url')

export const pinLuzValido = (pin: string, palabra: string) =>
  iguales(pin.replace(/\D/g, ''), PIN_LUZ) && iguales(normalizar(palabra), normalizar(PALABRA_LUZ))

export const pinAdminValido = (pin: string) =>
  !!process.env.ADMIN_PIN && iguales(pin.trim(), process.env.ADMIN_PIN.trim())

export async function rolActual(): Promise<Rol | null> {
  const [rol, sello] = ((await cookies()).get(COOKIE)?.value ?? '').split('.')
  return (rol === 'luz' || rol === 'admin') && sello && iguales(sello, firma(rol)) ? rol : null
}

export async function iniciarSesion(rol: Rol) {
  ;(await cookies()).set(COOKIE, `${rol}.${firma(rol)}`, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 365,
  })
}

export async function cerrarSesion() {
  ;(await cookies()).delete(COOKIE)
}
