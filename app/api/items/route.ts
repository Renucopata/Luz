import { crearItem } from '@/lib/almacen'
import { Aviso, enlace, ruta, texto } from '@/lib/api'
import { buscarPortada } from '@/lib/portada'
import { TIPOS_LISTA, type TipoLista } from '@/lib/tipos'

export const POST = ruta('todos', async ({ bd, datos }) => {
  const tipo = datos.tipo as TipoLista
  if (!TIPOS_LISTA.includes(tipo)) throw new Aviso('No sabemos en qué lista va esto.')
  const url = enlace(datos.enlace)
  const escrito = texto(datos.titulo, 160)
  if (tipo === 'cancion' && !url) throw new Aviso('Pega el enlace de la canción.')
  if (tipo !== 'cancion' && !escrito) throw new Aviso('Escribe un título.')
  const { titulo, portada } = url ? await buscarPortada(url) : { titulo: null, portada: null }
  return crearItem(bd, { tipo, titulo: escrito ?? titulo ?? new URL(url!).hostname.replace(/^www\./, ''), enlace: url, portada })
})
