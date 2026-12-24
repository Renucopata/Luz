import { ImageResponse } from 'next/og'
import { PAPELES, uriPapel, type NombrePapel } from './papeles'

/** Un paquete dibujado para los íconos y la vista previa del enlace en WhatsApp. */
export function dibujoPaquete(ancho: number, alto: number, papel: NombrePapel, escala: number) {
  const p = PAPELES[papel]
  const tiras = { cols: Math.ceil(ancho / (p.ancho * escala)), filas: Math.ceil(alto / (p.alto * escala)) }
  const cinta = Math.round(alto * 0.15)
  const mono = Math.round(alto * 0.72)
  const lazo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84" fill="${p.cinta}" stroke="#2B0A57" stroke-width="4" stroke-linejoin="round"><path d="M58 44 34 78l-2-13-13 2Z M62 44l24 34 2-13 13 2Z"/><path d="M60 42C40 4 6 2 5 26s32 28 55 16Z M60 42c20-38 54-40 55-16S83 54 60 42Z"/><rect x="48" y="30" width="24" height="24" rx="9"/></svg>`
  return new ImageResponse(
    (
      <div style={{ display: 'flex', position: 'relative', width: '100%', height: '100%', background: p.fondo }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', position: 'absolute', left: 0, top: 0, width: tiras.cols * p.ancho * escala, height: tiras.filas * p.alto * escala }}>
          {Array.from({ length: tiras.cols * tiras.filas }, (_, i) => <img key={i} alt="" src={uriPapel(p)} width={p.ancho * escala} height={p.alto * escala} />)}
        </div>
        <div style={{ position: 'absolute', left: (ancho - cinta) / 2, top: 0, width: cinta, height: alto, background: p.cinta }} />
        <div style={{ position: 'absolute', left: 0, top: (alto - cinta) / 2, width: ancho, height: cinta, background: p.cinta }} />
        <img alt="" src={`data:image/svg+xml,${encodeURIComponent(lazo)}`} width={mono} height={mono * 0.7} style={{ position: 'absolute', left: (ancho - mono) / 2, top: alto / 2 - mono * 0.36 }} />
      </div>
    ),
    { width: ancho, height: alto },
  )
}
