import { dibujoPaquete } from '@/lib/icono'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'
export default function Icono() {
  return dibujoPaquete(180, 180, 'flores', 0.85)
}
