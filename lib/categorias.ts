import {
  AirplaneTilt, BookOpen, Confetti, Couch, DeviceMobile, Dress, FilmSlate, ForkKnife, Gift, HairDryer, Heart, SketchLogo, Sneaker, type Icon,
} from '@phosphor-icons/react'
import type { NombrePapel } from './papeles'

export type Categoria = { nombre: string; icono: Icon; papel: NombrePapel }

export const CATEGORIAS: Record<string, Categoria> = {
  ropa: { nombre: 'Ropa', icono: Dress, papel: 'flores' },
  joyas: { nombre: 'Joyas', icono: SketchLogo, papel: 'rombos' },
  zapatos: { nombre: 'Zapatos', icono: Sneaker, papel: 'zigzag' },
  belleza: { nombre: 'Belleza', icono: HairDryer, papel: 'lunares' },
  comida: { nombre: 'Comida', icono: ForkKnife, papel: 'serpentina' },
  salida: { nombre: 'Salida', icono: Confetti, papel: 'confeti' },
  cine: { nombre: 'Cine', icono: FilmSlate, papel: 'estrellas' },
  viaje: { nombre: 'Viaje', icono: AirplaneTilt, papel: 'aguayo' },
  libros: { nombre: 'Libros', icono: BookOpen, papel: 'estrellas' },
  casa: { nombre: 'Casa', icono: Couch, papel: 'serpentina' },
  tecnologia: { nombre: 'Tecnología', icono: DeviceMobile, papel: 'rombos' },
  mimos: { nombre: 'Mimos', icono: Heart, papel: 'flores' },
  otro: { nombre: 'Otra cosa', icono: Gift, papel: 'aguayo' },
}

export const categoria = (c: string) => CATEGORIAS[c] ?? CATEGORIAS.otro
