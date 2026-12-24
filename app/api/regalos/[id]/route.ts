import { borrarRegalo } from '@/lib/almacen'
import { ruta } from '@/lib/api'

export const DELETE = ruta<{ id: string }>('admin', ({ bd, params }) => borrarRegalo(bd, params.id))
