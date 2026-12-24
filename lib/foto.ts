'use client'

/** Achica la foto en el teléfono antes de subirla: llega en un segundo y no llena la base de datos. */
export async function prepararFoto(archivo: File, lado = 1200): Promise<string> {
  const url = URL.createObjectURL(archivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k))
    c.height = Math.max(1, Math.round(img.naturalHeight * k))
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.8)
  } catch {
    throw new Error('No pudimos leer esa foto. Prueba con otra o con una captura de pantalla.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
