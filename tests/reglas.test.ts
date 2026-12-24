import { describe, expect, it } from 'vitest'
import { aCentavos, aEnlace, aInstagram, aWhatsapp, bs, estadoRegalo, normalizar } from '@/lib/reglas'
import type { Regalo } from '@/lib/tipos'

const ahora = Date.parse('2026-12-24T20:00:00Z')
const regalo = (x: Partial<Regalo>): Regalo => ({
  id: 'a', cerrado: false, categoria: 'ropa', titulo: 'Ropa', mensaje: null, monto: 10000, gastado: 0,
  abreEn: null, venceEn: null, abiertoEn: null, creadoEn: '2026-12-01T00:00:00Z', compras: [], ...x,
})

describe('palabra clave', () => {
  it('ignora mayúsculas, tildes y espacios', () => {
    for (const s of ['demasiadisimo', 'DEMASIADISIMO', 'Demasiadísimo ', ' demasiadi\u0301simo'])
      expect(normalizar(s)).toBe('demasiadisimo')
  })
})

describe('montos', () => {
  it.each([
    ['100', 10000], ['1.000', 100000], ['1,000', 100000], ['10,50', 1050], ['10.5', 1050],
    ['1.234,56', 123456], ['Bs 100', 10000], ['bs. 25', 2500],
  ])('%s', (texto, centavos) => expect(aCentavos(texto)).toBe(centavos))
  it.each(['', '0', '-5', 'abc', '1e9', ',5', '99999999999'])('rechaza "%s"', (t) => expect(aCentavos(t)).toBeNull())
  it('formatea', () => {
    expect(bs(9000)).toBe('Bs 90')
    expect(bs(123456)).toBe('Bs 1.234,56')
    expect(bs(100000000)).toBe('Bs 1.000.000')
  })
})

describe('estado del regalo', () => {
  it('recorre su vida', () => {
    expect(estadoRegalo(regalo({ abreEn: '2026-12-25T00:00:00Z' }), ahora)).toBe('programado')
    expect(estadoRegalo(regalo({ abreEn: '2026-12-24T20:00:00Z' }), ahora)).toBe('listo')
    expect(estadoRegalo(regalo({ abiertoEn: '2026-12-24T00:00:00Z' }), ahora)).toBe('activo')
    expect(estadoRegalo(regalo({ abiertoEn: '2026-12-24T00:00:00Z', gastado: 10000 }), ahora)).toBe('agotado')
    expect(estadoRegalo(regalo({ venceEn: '2026-12-24T19:59:59Z' }), ahora)).toBe('vencido')
  })
})

describe('contactos', () => {
  it('enlaces', () => {
    expect(aEnlace('tienda.com/x')).toBe('https://tienda.com/x')
    expect(aEnlace('http://a.com')).toBe('http://a.com/')
    expect(aEnlace('javascript:alert(1)')).toBeNull()
    expect(aEnlace('hola')).toBeNull()
  })
  it('instagram y whatsapp', () => {
    expect(aInstagram('@tienda.luz')).toBe('tienda.luz')
    expect(aInstagram('https://www.instagram.com/tienda.luz/?hl=es')).toBe('tienda.luz')
    expect(aInstagram('no válido')).toBeNull()
    expect(aWhatsapp('+591 700-12345')).toBe('59170012345')
    expect(aWhatsapp('https://wa.me/59170012345?text=hola')).toBe('59170012345')
    expect(aWhatsapp('700 12345')).toBe('59170012345')
    expect(aWhatsapp('123')).toBeNull()
  })
})
