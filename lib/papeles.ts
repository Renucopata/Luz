/**
 * Papeles de regalo. Cada uno es un mosaico SVG que sirve igual para el fondo CSS,
 * la caja 3D y la tarjeta del QR.
 */
export type Papel = {
  fondo: string
  /** Color de la cinta y los acentos sobre este papel. */
  cinta: string
  /** Segundo color de los rayos al abrir el regalo. */
  rayo: string
  ancho: number
  alto: number
  dibujo: string
}

export const TINTA = '#2B0A57'
export const COLORES = {
  rosa: '#FF3D93', naranja: '#FF8126', amarillo: '#FFCB1F', verde: '#1FCF82',
  celeste: '#1FC3F0', azul: '#2F55FF', violeta: '#7430FF', lima: '#BDF136',
}
const { rosa, naranja, amarillo, verde, celeste, azul, violeta, lima } = COLORES

const rect = (x: number, y: number, w: number, h: number, c: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${extra}/>`
const circ = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const rombo = (x: number, y: number, a: number, b: number, c: string) =>
  `<path d="M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}Z" fill="${c}"/>`
const linea = (d: string, c: string, w: number) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

function estrella(x: number, y: number, r: number, c: string) {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const k = i % 2 ? r * 0.5 : r
    return `${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`
  })
  return `<path d="M${p.join('L')}Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`
}
const flor = (x: number, y: number, r: number, c: string, centro: string) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2
    return circ(+(x + Math.cos(a) * r).toFixed(1), +(y + Math.sin(a) * r).toFixed(1), r * 0.72, c)
  }).join('') + circ(x, y, r * 0.6, centro)

const franjas: [number, string][] = [
  [14, rosa], [5, amarillo], [5, violeta], [26, naranja], [5, violeta], [5, lima], [14, celeste],
  [5, amarillo], [5, rosa], [26, violeta], [5, amarillo], [5, verde],
]
function aguayo() {
  let y = 0
  let s = ''
  for (const [h, c] of franjas) {
    s += rect(0, y, 48, h, c)
    if (h === 26) {
      const claro = c === naranja ? amarillo : rosa
      s += rombo(12, y + 13, 10, 10, claro) + rombo(12, y + 13, 5, 5, TINTA)
      s += rombo(36, y + 13, 10, 10, c === naranja ? rosa : lima) + rombo(36, y + 13, 5, 5, '#fff')
    }
    y += h
  }
  return s
}

export const PAPELES = {
  aguayo: { fondo: naranja, cinta: amarillo, rayo: rosa, ancho: 48, alto: 120, dibujo: aguayo() },
  lunares: {
    fondo: violeta, cinta: amarillo, rayo: rosa, ancho: 72, alto: 72,
    dibujo: rect(0, 0, 72, 72, violeta) + circ(18, 18, 11, amarillo) + circ(54, 54, 11, rosa) + circ(54, 18, 5, celeste) + circ(18, 54, 5, lima),
  },
  rombos: {
    fondo: celeste, cinta: rosa, rayo: violeta, ancho: 64, alto: 64,
    dibujo: rect(0, 0, 64, 64, celeste) + rombo(32, 32, 24, 28, violeta) + rombo(32, 32, 13, 15, lima) +
      [[0, 0], [64, 0], [0, 64], [64, 64]].map(([x, y]) => rombo(x, y, 9, 10, '#fff')).join(''),
  },
  serpentina: {
    fondo: naranja, cinta: violeta, rayo: amarillo, ancho: 80, alto: 60,
    dibujo: rect(0, 0, 80, 60, naranja) + linea('M-20 15Q0 -5 20 15T60 15T100 15', amarillo, 9) +
      linea('M-20 45Q0 25 20 45T60 45T100 45', rosa, 9) + circ(20, 31, 4, '#fff') + circ(60, 29, 4, TINTA),
  },
  estrellas: {
    fondo: azul, cinta: rosa, rayo: celeste, ancho: 84, alto: 84,
    dibujo: rect(0, 0, 84, 84, azul) + estrella(21, 22, 13, amarillo) + estrella(63, 62, 13, rosa) + estrella(62, 20, 6, '#fff') + estrella(20, 64, 6, lima),
  },
  confeti: {
    fondo: verde, cinta: amarillo, rayo: lima, ancho: 90, alto: 90,
    dibujo: rect(0, 0, 90, 90, verde) + rect(12, 12, 18, 8, rosa, 'rx="4" transform="rotate(35 21 16)"') +
      rect(56, 16, 18, 8, amarillo, 'rx="4" transform="rotate(-30 65 20)"') + rect(34, 42, 18, 8, violeta, 'rx="4" transform="rotate(80 43 46)"') +
      rect(66, 56, 18, 8, '#fff', 'rx="4" transform="rotate(20 75 60)"') + rect(10, 66, 18, 8, naranja, 'rx="4" transform="rotate(-55 19 70)"') +
      circ(43, 14, 5, celeste) + circ(16, 42, 5, amarillo) + circ(50, 76, 5, rosa),
  },
  flores: {
    fondo: rosa, cinta: lima, rayo: naranja, ancho: 88, alto: 88,
    dibujo: rect(0, 0, 88, 88, rosa) + flor(23, 24, 10, amarillo, violeta) + flor(66, 66, 10, '#fff', naranja) + flor(66, 21, 5, violeta, lima) + flor(22, 68, 5, celeste, '#fff'),
  },
  zigzag: {
    fondo: lima, cinta: rosa, rayo: verde, ancho: 48, alto: 72,
    dibujo: rect(0, 0, 48, 72, lima) + linea('M-12 24L12 6L36 24L60 6', violeta, 8) + linea('M-12 48L12 30L36 48L60 30', rosa, 8) + linea('M-12 72L12 54L36 72L60 54', amarillo, 8),
  },
} satisfies Record<string, Papel>

export type NombrePapel = keyof typeof PAPELES
const nombres = Object.keys(PAPELES) as NombrePapel[]

export const svgPapel = (p: Papel, escala = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${p.ancho * escala}" height="${p.alto * escala}" viewBox="0 0 ${p.ancho} ${p.alto}">${p.dibujo}</svg>`

export const uriPapel = (p: Papel, escala = 1) => `data:image/svg+xml,${encodeURIComponent(svgPapel(p, escala))}`

export const estiloPapel = (n: NombrePapel) => ({
  backgroundColor: PAPELES[n].fondo,
  backgroundImage: `url("${uriPapel(PAPELES[n])}")`,
})

/** Un regalo cerrado no revela su categoría: su papel sale solo del id. */
export function papelDeId(id: string): NombrePapel {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return nombres[h % nombres.length]
}
