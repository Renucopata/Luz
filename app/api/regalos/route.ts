import { crearRegalo } from '@/lib/almacen'
import { Aviso, obligatorio, ruta, texto } from '@/lib/api'

function fecha(v: unknown) {
  if (!v) return null
  const t = Date.parse(String(v))
  if (Number.isNaN(t)) throw new Aviso('Revisa las fechas.')
  return new Date(t).toISOString()
}

export const POST = ruta('admin', async ({ bd, datos }) => {
  const monto = datos.monto
  if (!Number.isInteger(monto) || (monto as number) <= 0 || (monto as number) > 1_000_000_000)
    throw new Aviso('Escribe un monto válido.')
  const abreEn = fecha(datos.abreEn)
  const venceEn = fecha(datos.venceEn)
  if (venceEn && Date.parse(venceEn) <= Date.now()) throw new Aviso('La fecha de vencimiento ya pasó.')
  if (venceEn && abreEn && venceEn <= abreEn) throw new Aviso('El regalo vence antes de poder abrirse.')
  return crearRegalo(bd, {
    categoria: obligatorio(datos.categoria, 'Elige para qué es el regalo.', 30),
    titulo: obligatorio(datos.titulo, 'Escribe para qué es el regalo.', 60),
    mensaje: texto(datos.mensaje, 400),
    monto: monto as number,
    abreEn,
    venceEn,
  })
})
