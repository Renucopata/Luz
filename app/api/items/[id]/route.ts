import { borrarItem } from '@/lib/almacen'
import { ruta } from '@/lib/api'

export const DELETE = ruta<{ id: string }>('todos', ({ bd, params }) => borrarItem(bd, params.id))
