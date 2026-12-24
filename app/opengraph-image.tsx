import { dibujoPaquete } from '@/lib/icono'

export const alt = 'Un regalo envuelto con papel de colores'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export default function Vista() {
  return dibujoPaquete(1200, 630, 'aguayo', 2.625)
}
