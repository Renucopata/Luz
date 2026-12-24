import { listarDeseos, listarItems, listarRegalos } from '@/lib/almacen'
import { ruta } from '@/lib/api'
import type { Estado } from '@/lib/tipos'

export const GET = ruta('todos', async ({ bd, rol }): Promise<Estado> => {
  const [deseos, regalos, items] = await Promise.all([listarDeseos(bd), listarRegalos(bd, rol), listarItems(bd)])
  const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return { rol, ahora: new Date().toISOString(), sitio: dominio ? `https://${dominio}` : null, deseos, regalos, items }
})
