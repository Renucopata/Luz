import { randomBytes } from 'node:crypto'
import type { Compra, Deseo, Item, Regalo, RegaloCerrado, Rol, TipoLista } from './tipos'

/** Lo mínimo que comparten `pg` y PGlite. */
export type Bd = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>
}

export const ESQUEMA = `
BEGIN;
SELECT pg_advisory_xact_lock(20102026);
CREATE TABLE IF NOT EXISTS fotos (
  id text PRIMARY KEY, mime text NOT NULL, datos bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS deseos (
  id text PRIMARY KEY, titulo text NOT NULL, enlace text, whatsapp text, instagram text, web text,
  nota text, prioridad int NOT NULL CHECK (prioridad BETWEEN 1 AND 3),
  foto_id text NOT NULL REFERENCES fotos(id), regalado_en timestamptz,
  creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS regalos (
  id text PRIMARY KEY, clave text NOT NULL, categoria text NOT NULL, titulo text NOT NULL, mensaje text,
  monto int NOT NULL CHECK (monto > 0), gastado int NOT NULL DEFAULT 0 CHECK (gastado BETWEEN 0 AND monto),
  abre_en timestamptz, vence_en timestamptz, abierto_en timestamptz,
  creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS compras (
  id text PRIMARY KEY, regalo_id text NOT NULL REFERENCES regalos(id) ON DELETE CASCADE,
  nombre text NOT NULL, precio int NOT NULL CHECK (precio > 0),
  creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS items (
  id text PRIMARY KEY, tipo text NOT NULL, titulo text NOT NULL, enlace text, portada text,
  creado_en timestamptz NOT NULL DEFAULT now()
);
COMMIT;`

const nuevoId = () => randomBytes(9).toString('base64url')
const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null)

type Fila = Record<string, any>

const aDeseo = (f: Fila): Deseo => ({
  id: f.id, titulo: f.titulo, enlace: f.enlace, whatsapp: f.whatsapp, instagram: f.instagram, web: f.web,
  nota: f.nota, prioridad: f.prioridad, fotoId: f.foto_id, regaladoEn: iso(f.regalado_en), creadoEn: iso(f.creado_en)!,
})

const aItem = (f: Fila): Item => ({
  id: f.id, tipo: f.tipo, titulo: f.titulo, enlace: f.enlace, portada: f.portada, creadoEn: iso(f.creado_en)!,
})

/** Luz nunca recibe el contenido de un regalo que no abrió: así la sorpresa no se puede espiar. */
function aRegalo(f: Fila, compras: Compra[], rol: Rol): Regalo | RegaloCerrado {
  const base = { id: f.id, abreEn: iso(f.abre_en), venceEn: iso(f.vence_en), creadoEn: iso(f.creado_en)! }
  if (rol === 'luz' && !f.abierto_en) return { ...base, cerrado: true }
  return {
    ...base, cerrado: false, categoria: f.categoria, titulo: f.titulo, mensaje: f.mensaje, monto: f.monto,
    gastado: f.gastado, abiertoEn: iso(f.abierto_en), compras, ...(rol === 'admin' && { clave: f.clave }),
  }
}

/* ---------- Deseos ---------- */

export type DatosDeseo = Pick<Deseo, 'titulo' | 'enlace' | 'whatsapp' | 'instagram' | 'web' | 'nota' | 'prioridad'>
export type Foto = { mime: string; datos: Uint8Array }

export async function listarDeseos(bd: Bd) {
  return (await bd.query('SELECT * FROM deseos ORDER BY creado_en DESC')).rows.map(aDeseo)
}

async function guardarFoto(bd: Bd, foto: Foto) {
  const id = nuevoId()
  await bd.query('INSERT INTO fotos (id, mime, datos) VALUES ($1, $2, $3)', [id, foto.mime, foto.datos])
  return id
}

export async function leerFoto(bd: Bd, id: string): Promise<Foto | null> {
  return (await bd.query<Foto>('SELECT mime, datos FROM fotos WHERE id = $1', [id])).rows[0] ?? null
}

export async function crearDeseo(bd: Bd, d: DatosDeseo, foto: Foto) {
  const fotoId = await guardarFoto(bd, foto)
  const { rows } = await bd.query(
    `INSERT INTO deseos (id, titulo, enlace, whatsapp, instagram, web, nota, prioridad, foto_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [nuevoId(), d.titulo, d.enlace, d.whatsapp, d.instagram, d.web, d.nota, d.prioridad, fotoId],
  )
  return aDeseo(rows[0])
}

export async function editarDeseo(bd: Bd, id: string, d: DatosDeseo, foto: Foto | null) {
  const anterior = (await bd.query<Fila>('SELECT foto_id FROM deseos WHERE id = $1', [id])).rows[0]
  if (!anterior) return null
  const fotoId = foto ? await guardarFoto(bd, foto) : anterior.foto_id
  const { rows } = await bd.query(
    `UPDATE deseos SET titulo=$2, enlace=$3, whatsapp=$4, instagram=$5, web=$6, nota=$7, prioridad=$8, foto_id=$9
     WHERE id=$1 RETURNING *`,
    [id, d.titulo, d.enlace, d.whatsapp, d.instagram, d.web, d.nota, d.prioridad, fotoId],
  )
  if (foto) await bd.query('DELETE FROM fotos WHERE id = $1', [anterior.foto_id])
  return rows[0] ? aDeseo(rows[0]) : null
}

export async function marcarDeseo(bd: Bd, id: string, regalado: boolean) {
  await bd.query('UPDATE deseos SET regalado_en = CASE WHEN $2::boolean THEN now() END WHERE id = $1', [id, regalado])
}

export async function borrarDeseo(bd: Bd, id: string) {
  const { rows } = await bd.query<Fila>('DELETE FROM deseos WHERE id = $1 RETURNING foto_id', [id])
  if (rows[0]) await bd.query('DELETE FROM fotos WHERE id = $1', [rows[0].foto_id])
}

/* ---------- Regalos ---------- */

export type DatosRegalo = Pick<Regalo, 'categoria' | 'titulo' | 'mensaje' | 'monto' | 'abreEn' | 'venceEn'>

export async function listarRegalos(bd: Bd, rol: Rol) {
  const regalos = await bd.query<Fila>('SELECT * FROM regalos ORDER BY creado_en DESC')
  const compras = await bd.query<Fila>('SELECT * FROM compras ORDER BY creado_en DESC')
  return regalos.rows.map((f) =>
    aRegalo(
      f,
      compras.rows
        .filter((c) => c.regalo_id === f.id)
        .map((c) => ({ id: c.id, nombre: c.nombre, precio: c.precio, creadoEn: iso(c.creado_en)! })),
      rol,
    ),
  )
}

export async function crearRegalo(bd: Bd, d: DatosRegalo) {
  const { rows } = await bd.query(
    `INSERT INTO regalos (id, clave, categoria, titulo, mensaje, monto, abre_en, vence_en)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [nuevoId(), nuevoId(), d.categoria, d.titulo, d.mensaje, d.monto, d.abreEn, d.venceEn],
  )
  return aRegalo(rows[0], [], 'admin') as Regalo
}

export async function claveValida(bd: Bd, id: string, clave: string) {
  return (await bd.query('SELECT 1 FROM regalos WHERE id = $1 AND clave = $2', [id, clave])).rows.length > 0
}

/** Marca el regalo como abierto si ya llegó su hora y no venció. Abrirlo dos veces no cambia nada. */
export async function abrirRegalo(bd: Bd, id: string): Promise<Regalo | 'no-existe' | 'temprano' | 'vencido'> {
  await bd.query(
    `UPDATE regalos SET abierto_en = now() WHERE id = $1 AND abierto_en IS NULL
     AND (abre_en IS NULL OR abre_en <= now()) AND (vence_en IS NULL OR vence_en > now())`,
    [id],
  )
  const regalo = (await listarRegalos(bd, 'admin')).find((r) => r.id === id) as Regalo | undefined
  if (!regalo) return 'no-existe'
  if (!regalo.abiertoEn) return regalo.venceEn && Date.parse(regalo.venceEn) <= Date.now() ? 'vencido' : 'temprano'
  delete regalo.clave
  return regalo
}

export async function borrarRegalo(bd: Bd, id: string) {
  await bd.query('DELETE FROM regalos WHERE id = $1', [id])
}

/** Descuenta y anota la compra en una sola sentencia: dos toques seguidos no pueden gastar de más. */
export async function anotarCompra(bd: Bd, regaloId: string, nombre: string, precio: number) {
  const { rows } = await bd.query(
    `WITH r AS (
       UPDATE regalos SET gastado = gastado + $3
       WHERE id = $1 AND abierto_en IS NOT NULL AND gastado + $3 <= monto AND (vence_en IS NULL OR vence_en > now())
       RETURNING id)
     INSERT INTO compras (id, regalo_id, nombre, precio) SELECT $2, id, $4, $3 FROM r RETURNING id`,
    [regaloId, nuevoId(), precio, nombre],
  )
  return rows.length > 0
}

export async function borrarCompra(bd: Bd, id: string) {
  await bd.query(
    `WITH c AS (DELETE FROM compras WHERE id = $1 RETURNING regalo_id, precio)
     UPDATE regalos SET gastado = gastado - c.precio FROM c WHERE regalos.id = c.regalo_id`,
    [id],
  )
}

/* ---------- Películas, lugares, eventos y canciones ---------- */

export async function listarItems(bd: Bd) {
  return (await bd.query('SELECT * FROM items ORDER BY creado_en DESC')).rows.map(aItem)
}

export async function crearItem(
  bd: Bd,
  d: { tipo: TipoLista; titulo: string; enlace: string | null; portada: string | null },
) {
  const { rows } = await bd.query(
    'INSERT INTO items (id, tipo, titulo, enlace, portada) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [nuevoId(), d.tipo, d.titulo, d.enlace, d.portada],
  )
  return aItem(rows[0])
}

export async function borrarItem(bd: Bd, id: string) {
  await bd.query('DELETE FROM items WHERE id = $1', [id])
}
