import 'server-only'

const SERVICIOS: [RegExp, string][] = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'https://www.youtube.com/oembed?format=json&url='],
  [/(^|\.)spotify\.com$/, 'https://open.spotify.com/oembed?url='],
]

/** Título y portada de un enlace de YouTube o Spotify. Si no responde, la canción se guarda igual. */
export async function buscarPortada(enlace: string): Promise<{ titulo: string | null; portada: string | null }> {
  const nada = { titulo: null, portada: null }
  const servicio = SERVICIOS.find(([host]) => host.test(new URL(enlace).hostname))
  if (!servicio) return nada
  try {
    const r = await fetch(servicio[1] + encodeURIComponent(enlace), { signal: AbortSignal.timeout(4000) })
    if (!r.ok) return nada
    const d = (await r.json()) as { title?: unknown; thumbnail_url?: unknown }
    return {
      titulo: typeof d.title === 'string' ? d.title.slice(0, 160) : null,
      portada: typeof d.thumbnail_url === 'string' && d.thumbnail_url.startsWith('https://') ? d.thumbnail_url : null,
    }
  } catch {
    return nada
  }
}
