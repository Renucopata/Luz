import { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import * as a from '@/lib/almacen'
import type { Regalo } from '@/lib/tipos'

let pg: PGlite
let bd: a.Bd
beforeAll(async () => {
  pg = new PGlite('memory://')
  bd = pg as unknown as a.Bd
  await pg.exec(a.ESQUEMA)
  await pg.exec(a.ESQUEMA) // arrancar dos veces no debe romper nada
})
beforeEach(async () => { await pg.exec('TRUNCATE compras, regalos, items, deseos, fotos') })

const enHoras = (h: number) => new Date(Date.now() + h * 3600e3).toISOString()
const cupon = (x: Partial<a.DatosRegalo> = {}) =>
  a.crearRegalo(bd, { categoria: 'ropa', titulo: 'Ropa', mensaje: 'Te amo', monto: 10000, abreEn: null, venceEn: null, ...x })
const leer = async (id: string) => (await a.listarRegalos(bd, 'admin')).find((r) => r.id === id) as Regalo
const deseo: a.DatosDeseo = { titulo: 'Aretes', enlace: 'https://a.com/', whatsapp: null, instagram: null, web: null, nota: null, prioridad: 1 }
const foto = (n: number): a.Foto => ({ mime: 'image/jpeg', datos: new Uint8Array([n, 0, 255]) })

describe('regalos', () => {
  it('no le revela nada a Luz antes de abrirlo', async () => {
    const r = await cupon()
    const [visto] = await a.listarRegalos(bd, 'luz')
    expect(Object.keys(visto).sort()).toEqual(['abreEn', 'cerrado', 'creadoEn', 'id', 'venceEn'])
    await a.abrirRegalo(bd, r.id)
    const [abierto] = await a.listarRegalos(bd, 'luz')
    expect(abierto).toMatchObject({ cerrado: false, monto: 10000, titulo: 'Ropa' })
    expect(abierto).not.toHaveProperty('clave')
  })
  it('respeta la hora de apertura y el vencimiento', async () => {
    expect(await a.abrirRegalo(bd, (await cupon({ abreEn: enHoras(1) })).id)).toBe('temprano')
    expect(await a.abrirRegalo(bd, (await cupon({ venceEn: enHoras(-1) })).id)).toBe('vencido')
    expect(await a.abrirRegalo(bd, 'nada')).toBe('no-existe')
    expect(await a.abrirRegalo(bd, (await cupon({ abreEn: enHoras(-1), venceEn: enHoras(1) })).id)).toMatchObject({ monto: 10000 })
  })
  it('abrirlo de nuevo conserva la primera fecha', async () => {
    const { id } = await cupon()
    const uno = (await a.abrirRegalo(bd, id)) as Regalo
    expect(((await a.abrirRegalo(bd, id)) as Regalo).abiertoEn).toBe(uno.abiertoEn)
  })
  it('descuenta las compras y las devuelve al borrarlas', async () => {
    const { id } = await cupon()
    await a.abrirRegalo(bd, id)
    expect(await a.anotarCompra(bd, id, 'Polera', 1000)).toBe(true)
    let r = await leer(id)
    expect(r.monto - r.gastado).toBe(9000)
    expect(r.compras).toMatchObject([{ nombre: 'Polera', precio: 1000 }])
    await a.borrarCompra(bd, r.compras[0].id)
    r = await leer(id)
    expect([r.gastado, r.compras.length]).toEqual([0, 0])
  })
  it('no deja gastar más de lo que queda, ni con toques simultáneos', async () => {
    const { id } = await cupon()
    await a.abrirRegalo(bd, id)
    const ok = await Promise.all([6000, 6000, 6000].map((p) => a.anotarCompra(bd, id, 'x', p)))
    expect(ok.filter(Boolean)).toHaveLength(1)
    expect((await leer(id)).gastado).toBe(6000)
    expect(await a.anotarCompra(bd, id, 'exacto', 4000)).toBe(true)
  })
  it('no deja gastar un regalo cerrado o vencido', async () => {
    const cerrado = await cupon()
    expect(await a.anotarCompra(bd, cerrado.id, 'x', 1)).toBe(false)
    await a.abrirRegalo(bd, cerrado.id)
    await pg.query("UPDATE regalos SET vence_en = now() - interval '1 minute' WHERE id = $1", [cerrado.id])
    expect(await a.anotarCompra(bd, cerrado.id, 'x', 1)).toBe(false)
  })
  it('valida la clave del QR y borra con sus compras', async () => {
    const r = await cupon()
    expect(await a.claveValida(bd, r.id, r.clave!)).toBe(true)
    expect(await a.claveValida(bd, r.id, 'otra')).toBe(false)
    await a.abrirRegalo(bd, r.id)
    await a.anotarCompra(bd, r.id, 'x', 100)
    await a.borrarRegalo(bd, r.id)
    expect((await pg.query('SELECT * FROM compras')).rows).toHaveLength(0)
  })
})

describe('deseos', () => {
  it('guarda la foto intacta, y la reemplaza sin dejar basura', async () => {
    const d = await a.crearDeseo(bd, deseo, foto(1))
    expect([...(await a.leerFoto(bd, d.fotoId))!.datos]).toEqual([1, 0, 255])
    const e = (await a.editarDeseo(bd, d.id, { ...deseo, titulo: 'Collar' }, foto(2)))!
    expect(e.titulo).toBe('Collar')
    expect(await a.leerFoto(bd, d.fotoId)).toBeNull()
    const igual = (await a.editarDeseo(bd, d.id, deseo, null))!
    expect(igual.fotoId).toBe(e.fotoId)
    await a.borrarDeseo(bd, d.id)
    expect((await pg.query('SELECT * FROM fotos')).rows).toHaveLength(0)
  })
  it('se marca y desmarca como regalado', async () => {
    const d = await a.crearDeseo(bd, deseo, foto(1))
    await a.marcarDeseo(bd, d.id, true)
    expect((await a.listarDeseos(bd))[0].regaladoEn).not.toBeNull()
    await a.marcarDeseo(bd, d.id, false)
    expect((await a.listarDeseos(bd))[0].regaladoEn).toBeNull()
  })
})

it('listas de planes y canciones', async () => {
  const i = await a.crearItem(bd, { tipo: 'pelicula', titulo: 'Coco', enlace: null, portada: null })
  expect(await a.listarItems(bd)).toMatchObject([{ titulo: 'Coco', tipo: 'pelicula' }])
  await a.borrarItem(bd, i.id)
  expect(await a.listarItems(bd)).toHaveLength(0)
})
