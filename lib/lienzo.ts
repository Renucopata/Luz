'use client'
import QRCode from 'qrcode'
import { PAPELES, TINTA, uriPapel, type NombrePapel, type Papel } from './papeles'
import { bs } from './reglas'

async function fuente(tam: number, cual: 'titulo' | 'texto' = 'titulo', peso = '') {
  const familia = getComputedStyle(document.documentElement).getPropertyValue(`--fuente-${cual}`).trim() || 'sans-serif'
  const f = `${peso} ${tam}px ${familia}`.trim()
  await document.fonts.load(f, 'Luz ¿ñá?').catch(() => {})
  return f
}

async function mosaico(p: Papel, escala: number) {
  const img = new Image()
  img.src = uriPapel(p, escala)
  await img.decode()
  const c = document.createElement('canvas')
  c.width = p.ancho * escala
  c.height = p.alto * escala
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c
}

export const mosaicoPapel = (n: NombrePapel, escala: number) => mosaico(PAPELES[n], escala)

function lienzo(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function redondo(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) {
  x.beginPath()
  x.roundRect(a, b, w, h, r)
}

function ajustar(x: CanvasRenderingContext2D, texto: string, ancho: number) {
  const lineas: string[] = []
  let l = ''
  for (const p of texto.split(' ')) {
    const n = l ? `${l} ${p}` : p
    if (l && x.measureText(n).width > ancho) {
      lineas.push(l)
      l = p
    } else l = n
  }
  return [...lineas, l]
}

/** El frente del cupón que sale de la caja 3D. */
export async function dibujarCupon(papel: NombrePapel, titulo: string, monto: number) {
  const W = 1040, H = 620, corte = 330
  const [c, x] = lienzo(W, H)
  redondo(x, 0, 0, W, H, 60)
  x.clip()
  x.fillStyle = x.createPattern(await mosaicoPapel(papel, 2.6), 'repeat')!
  x.fillRect(0, 0, W, H)
  x.fillStyle = '#fff'
  x.fillRect(0, corte, W, H)
  x.textAlign = 'center'
  x.fillStyle = TINTA
  let f = await fuente(92)
  x.font = f
  const ancho = Math.min(W - 120, x.measureText(titulo).width + 110)
  x.fillStyle = '#fff'
  redondo(x, (W - ancho) / 2, 92, ancho, 150, 75)
  x.fill()
  x.fillStyle = TINTA
  x.fillText(titulo, W / 2, 199, W - 220)
  // "Bs" va en la letra de texto: en la de títulos la B parece un 8.
  const numero = bs(monto).slice(3)
  const letra = await fuente(120, 'texto', '800')
  f = await fuente(190)
  x.font = f
  const wn = x.measureText(numero).width
  x.font = letra
  const wb = x.measureText('Bs').width + 34
  const k = Math.min(1, (W - 140) / (wn + wb))
  x.save()
  x.translate(W / 2 - ((wn + wb) * k) / 2, 545)
  x.scale(k, k)
  x.textAlign = 'left'
  x.fillText('Bs', 0, 0)
  x.font = f
  x.fillText(numero, wb, 0)
  x.restore()
  x.globalCompositeOperation = 'destination-out'
  for (const px of [0, W]) {
    x.beginPath()
    x.arc(px, corte, 44, 0, 7)
    x.fill()
  }
  return c
}

/** La tarjeta con el QR, lista para mandar por WhatsApp. */
export async function dibujarTarjetaQr(papel: NombrePapel, enlace: string, pie: string | null): Promise<Blob> {
  const W = 1080, H = 1440
  const [c, x] = lienzo(W, H)
  x.fillStyle = x.createPattern(await mosaicoPapel(papel, 3), 'repeat')!
  x.fillRect(0, 0, W, H)
  x.fillStyle = '#fff'
  redondo(x, 90, 90, W - 180, H - 180, 90)
  x.fill()
  x.fillStyle = TINTA
  x.textAlign = 'center'
  x.font = await fuente(104)
  x.fillText('Luz, tienes', W / 2, 270)
  x.fillText('un regalo', W / 2, 380)

  const qr = QRCode.create(enlace, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size
  const lado = Math.floor(700 / n) * n
  const m = lado / n
  // En píxeles enteros: medio píxel deja rayitas entre módulos y algunos lectores fallan.
  const x0 = Math.round((W - lado) / 2), y0 = 450
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (qr.modules.get(i, j)) x.fillRect(x0 + j * m, y0 + i * m, m, m)

  x.font = await fuente(44, 'texto', '600')
  ajustar(x, pie ?? 'Escanéalo con la cámara para abrirlo', 760).slice(0, 2).forEach((l, i) => x.fillText(l, W / 2, 1232 + i * 54))
  return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo crear la imagen.'))), 'image/png'))
}
