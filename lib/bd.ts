import 'server-only'
import { ESQUEMA, type Bd } from './almacen'

const g = globalThis as unknown as { __bd?: Promise<Bd> }

async function conectar(): Promise<Bd> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (url) {
    const { Pool } = await import('pg')
    const pool = new Pool({ connectionString: url, max: 5 })
    // Sin este manejador, una conexión cortada por Neon tumbaría el proceso.
    pool.on('error', () => {})
    await pool.query(ESQUEMA)
    return pool as unknown as Bd
  }
  if (process.env.VERCEL) throw new Error('Falta conectar la base de datos (DATABASE_URL).')
  const { mkdir } = await import('node:fs/promises')
  const { PGlite } = await import('@electric-sql/pglite')
  await mkdir('.data', { recursive: true })
  const local = new PGlite('.data/pg')
  await local.exec(ESQUEMA)
  return local as unknown as Bd
}

export function bd(): Promise<Bd> {
  return (g.__bd ??= conectar().catch((e) => {
    g.__bd = undefined
    throw e
  }))
}
