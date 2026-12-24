import { borrarDeseo, editarDeseo, marcarDeseo } from '@/lib/almacen'
import { Aviso, leerDeseo, leerFotoSubida, ruta } from '@/lib/api'

type P = { id: string }

export const PATCH = ruta<P>('todos', async ({ bd, params, datos }) => {
  if (typeof datos.regalado === 'boolean') return marcarDeseo(bd, params.id, datos.regalado)
  const d = await editarDeseo(bd, params.id, leerDeseo(datos), leerFotoSubida(datos.foto))
  if (!d) throw new Aviso('Ese deseo ya no está en la lista.', 404)
  return d
})

export const DELETE = ruta<P>('todos', ({ bd, params }) => borrarDeseo(bd, params.id))
