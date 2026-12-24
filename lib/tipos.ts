export type Rol = 'luz' | 'admin'

export type Deseo = {
  id: string
  titulo: string
  enlace: string | null
  whatsapp: string | null
  instagram: string | null
  web: string | null
  nota: string | null
  prioridad: 1 | 2 | 3
  fotoId: string
  regaladoEn: string | null
  creadoEn: string
}

export type Compra = { id: string; nombre: string; precio: number; creadoEn: string }

/** Lo que se puede saber de un regalo sin abrirlo. */
export type RegaloCerrado = {
  id: string
  cerrado: true
  abreEn: string | null
  venceEn: string | null
  creadoEn: string
}

/** Todos los montos van en centavos. */
export type Regalo = Omit<RegaloCerrado, 'cerrado'> & {
  cerrado: false
  categoria: string
  titulo: string
  mensaje: string | null
  monto: number
  gastado: number
  abiertoEn: string | null
  compras: Compra[]
  /** Solo la recibe el admin, para armar el QR. */
  clave?: string
}

export const TIPOS_LISTA = ['pelicula', 'lugar', 'evento', 'cancion'] as const
export type TipoLista = (typeof TIPOS_LISTA)[number]

export type Item = {
  id: string
  tipo: TipoLista
  titulo: string
  enlace: string | null
  portada: string | null
  creadoEn: string
}

export type Estado = {
  rol: Rol
  ahora: string
  /** Dirección pública de la app, para que el QR nunca apunte a un despliegue de prueba. */
  sitio: string | null
  deseos: Deseo[]
  regalos: (Regalo | RegaloCerrado)[]
  items: Item[]
}
