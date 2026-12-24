import { borrarCompra } from '@/lib/almacen'
import { ruta } from '@/lib/api'

export const DELETE = ruta<{ id: string }>('todos', ({ bd, params }) => borrarCompra(bd, params.id))
