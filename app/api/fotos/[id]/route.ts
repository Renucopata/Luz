import { leerFoto } from '@/lib/almacen'
import { Aviso, ruta } from '@/lib/api'

export const GET = ruta<{ id: string }>('todos', async ({ bd, params }) => {
  const foto = await leerFoto(bd, params.id)
  if (!foto) throw new Aviso('No encontramos esa foto.', 404)
  return new Response(new Uint8Array(foto.datos), {
    headers: { 'Content-Type': foto.mime, 'Cache-Control': 'private, max-age=31536000, immutable' },
  })
})
