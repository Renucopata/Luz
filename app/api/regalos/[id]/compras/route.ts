import { anotarCompra } from '@/lib/almacen'
import { Aviso, obligatorio, ruta } from '@/lib/api'

export const POST = ruta<{ id: string }>('todos', async ({ bd, params, datos }) => {
  const nombre = obligatorio(datos.nombre, 'Escribe qué compraste.', 100)
  if (!Number.isInteger(datos.precio) || (datos.precio as number) <= 0 || (datos.precio as number) > 1_000_000_000)
    throw new Aviso('Escribe un precio válido.')
  if (!(await anotarCompra(bd, params.id, nombre, datos.precio as number)))
    throw new Aviso('No alcanza: esa compra cuesta más de lo que queda, o el cupón ya venció.', 409)
})
