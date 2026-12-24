import { abrirRegalo, listarRegalos } from '@/lib/almacen'
import { Aviso, ruta } from '@/lib/api'

export const POST = ruta<{ id: string }>('todos', async ({ bd, rol, params }) => {
  // El admin solo prueba la animación: no le gasta la sorpresa a Luz.
  if (rol === 'admin') {
    const r = (await listarRegalos(bd, rol)).find((x) => x.id === params.id)
    if (!r) throw new Aviso('Este regalo ya no existe.', 404)
    return r
  }
  const r = await abrirRegalo(bd, params.id)
  if (r === 'no-existe') throw new Aviso('Este regalo ya no existe.', 404)
  if (r === 'temprano') throw new Aviso('Todavía no es hora de abrirlo.', 409)
  if (r === 'vencido') throw new Aviso('Este regalo ya venció.', 409)
  return r
})
