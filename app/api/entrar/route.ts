import { claveValida } from '@/lib/almacen'
import { Aviso, responderError } from '@/lib/api'
import { bd } from '@/lib/bd'
import { cerrarSesion, iniciarSesion, pinAdminValido, pinLuzValido, rolActual } from '@/lib/sesion'

export async function POST(req: Request) {
  try {
    const d = (await req.json().catch(() => ({}))) as Record<string, unknown>
    const s = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : '')
    if (d.regalo) {
      // Entrada por QR: la clave del regalo hace de PIN. Si ya hay sesión, no la cambia.
      if (await rolActual()) return Response.json({ ok: true })
      if (!(await claveValida(await bd(), s('regalo'), s('clave')))) throw new Aviso('Este QR ya no funciona.', 401)
      await iniciarSesion('luz')
    } else if (d.admin) {
      if (!process.env.ADMIN_PIN) throw new Aviso('Falta configurar ADMIN_PIN en Vercel.', 503)
      if (!pinAdminValido(s('pin'))) throw new Aviso('Ese no es tu PIN.', 401)
      await iniciarSesion('admin')
    } else {
      if (!pinLuzValido(s('pin'), s('palabra')))
        throw new Aviso('El PIN o la palabra clave no coinciden. Pista: nuestra fecha y cuánto te quiero.', 401)
      await iniciarSesion('luz')
    }
    return Response.json({ ok: true })
  } catch (e) {
    return responderError(e)
  }
}

export async function DELETE() {
  await cerrarSesion()
  return Response.json({ ok: true })
}
