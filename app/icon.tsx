import { dibujoPaquete } from '@/lib/icono'

export const size = { width: 512, height: 512 }
export const contentType = 'image/png'
export default function Icono() {
  return dibujoPaquete(512, 512, 'flores', 2.4)
}
