import type { Regalo, RegaloCerrado } from './tipos'

export type EstadoRegalo = 'programado' | 'listo' | 'activo' | 'agotado' | 'vencido'

type Fechas = { abreEn: string | null; venceEn: string | null }

export function estadoRegalo(r: Regalo | RegaloCerrado, ahora: number): EstadoRegalo {
  if (!r.cerrado && r.abiertoEn && r.gastado >= r.monto) return 'agotado'
  if (vencido(r, ahora)) return 'vencido'
  if (!r.cerrado && r.abiertoEn) return 'activo'
  return programado(r, ahora) ? 'programado' : 'listo'
}

export const vencido = (r: Fechas, ahora: number) => !!r.venceEn && Date.parse(r.venceEn) <= ahora
export const programado = (r: Fechas, ahora: number) => !!r.abreEn && Date.parse(r.abreEn) > ahora

/** "Demasiadísimo " y "DEMASIADISIMO" valen lo mismo. */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, '').toLowerCase()

/** "1.000", "10,50", "10.5" o "Bs 100" a centavos. Devuelve null si no es un monto válido. */
export function aCentavos(texto: string): number | null {
  let s = texto.replace(/bs\.?/i, '').replace(/\s/g, '')
  if (!/^\d[\d.,]*$/.test(s)) return null
  const decimal = s.match(/[.,](\d{1,2})$/)
  const decimales = decimal ? decimal[1].padEnd(2, '0') : '00'
  if (decimal) s = s.slice(0, -decimal[0].length)
  const entero = s.replace(/[.,]/g, '')
  if (!entero) return null
  const total = Number(entero) * 100 + Number(decimales)
  return total > 0 && total <= 1_000_000_000 ? total : null
}

export function bs(centavos: number): string {
  const entero = Math.floor(centavos / 100).toString().replace(/\B(?=(\d{3})+$)/g, '.')
  const resto = centavos % 100
  return `Bs ${entero}${resto ? ',' + String(resto).padStart(2, '0') : ''}`
}

/** Acepta "tienda.com/x" y devuelve una URL http(s), o null si no lo es. */
export function aEnlace(texto: string): string | null {
  const s = texto.trim()
  if (!s) return null
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) && !/^[^/:]+\.[^/:]+:\d/.test(s) ? s : `https://${s}`)
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null
  } catch {
    return null
  }
}

export function aInstagram(texto: string): string | null {
  const s = texto.trim()
  if (!s) return null
  const usuario = s.replace(/^.*instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0]
  return /^[\w.]{1,30}$/.test(usuario) ? usuario : null
}

export function aWhatsapp(texto: string): string | null {
  const s = texto.trim().replace(/^.*wa\.me\//i, '').replace(/[?].*$/, '')
  const n = s.replace(/\D/g, '')
  // Un celular boliviano escrito sin código de país.
  if (/^[67]\d{7}$/.test(n)) return `591${n}`
  return n.length >= 7 && n.length <= 15 ? n : null
}
