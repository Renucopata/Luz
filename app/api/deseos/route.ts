import { crearDeseo } from '@/lib/almacen'
import { Aviso, leerDeseo, leerFotoSubida, ruta } from '@/lib/api'

export const POST = ruta('todos', async ({ bd, datos }) => {
  const foto = leerFotoSubida(datos.foto)
  if (!foto) throw new Aviso('Falta la foto de lo que quieres.')
  return crearDeseo(bd, leerDeseo(datos), foto)
})
