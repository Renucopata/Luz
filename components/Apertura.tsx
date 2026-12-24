'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { categoria } from '@/lib/categorias'
import { ahoraServidor, avisar, pedir, recargar } from '@/lib/cliente'
import type { EscenaRegalo } from '@/lib/escena'
import { dibujarCupon } from '@/lib/lienzo'
import { PAPELES, type NombrePapel } from '@/lib/papeles'
import { sonarExplosion, sonarGolpe, sonarPremio, sonarSubida } from '@/lib/sonido'
import type { Regalo } from '@/lib/tipos'
import { Cupon } from './Regalos'

const FRASES = ['Toca el regalo', '¡Más fuerte!', '¡Una vez más!']

export function Apertura({ id, papel, admin }: { id: string; papel: NombrePapel; admin: boolean }) {
  const router = useRouter()
  const lienzo = useRef<HTMLCanvasElement>(null)
  const escena = useRef<EscenaRegalo>(undefined)
  const [lista, setLista] = useState(false)
  const [golpes, setGolpes] = useState(0)
  const [fase, setFase] = useState<'cerrado' | 'abriendo' | 'premio'>('cerrado')
  const [destello, setDestello] = useState(false)
  const [regalo, setRegalo] = useState<Regalo>()

  useEffect(() => {
    let vivo = true
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches
    import('@/lib/escena')
      .then(({ EscenaRegalo }) => EscenaRegalo.crear(lienzo.current!, papel, calma))
      .then((e) => {
        if (!vivo) return e.liberar()
        escena.current = e
        // La invitación a tocar aparece cuando la caja ya cayó.
        return Promise.race([e.entrar(), new Promise<void>((ok) => setTimeout(ok, 2500))])
      })
      .catch((e) => console.warn('Sin 3D, el regalo se abre igual:', e))
      .finally(() => vivo && setLista(true))
    return () => {
      vivo = false
      escena.current?.liberar()
      escena.current = undefined
    }
  }, [papel])

  async function tocar() {
    if (!lista || fase !== 'cerrado') return
    const n = golpes + 1
    setGolpes(n)
    sonarGolpe(n)
    escena.current?.golpear(n)
    if (n < FRASES.length) return

    setFase('abriendo')
    escena.current?.esperar()
    try {
      const [r] = await Promise.all([pedir<Regalo>(`/api/regalos/${id}/abrir`, 'POST'), new Promise((ok) => setTimeout(ok, 450))])
      setRegalo(r)
      const e = escena.current
      if (e) {
        const frente = await dibujarCupon(categoria(r.categoria).papel, r.titulo, r.monto)
        sonarSubida()
        await e.abrir(frente, () => { setDestello(true); sonarExplosion() }, sonarPremio)
        await new Promise((ok) => setTimeout(ok, 700))
        await e.soltarCupon()
      } else sonarPremio()
      setFase('premio')
      void recargar()
    } catch (x) {
      avisar((x as Error).message)
      escena.current?.calmar()
      setGolpes(0)
      setFase('cerrado')
      void recargar()
    }
  }

  const P = PAPELES[papel]
  return (
    <main className="apertura" data-fase={fase} style={{ '--a': P.fondo, '--b': P.rayo } as CSSProperties}>
      <div className="rayos" />
      <canvas ref={lienzo} aria-hidden />
      {fase === 'cerrado' && (
        <>
          <div className="arriba-texto"><h1>{admin ? 'Así lo verá Luz' : 'Luz, esto es para ti'}</h1></div>
          {lista && (
            <>
              <button type="button" className="toque" onClick={tocar} aria-label={`${FRASES[golpes]}, toque ${golpes + 1} de 3`} />
              <div className="rotulo" aria-hidden>
                <p>{FRASES[golpes]}</p>
                <span className="puntos">{FRASES.map((f, i) => <i key={f} data-si={i < golpes || undefined} />)}</span>
              </div>
            </>
          )}
        </>
      )}
      {destello && <div className="destello" />}
      {fase === 'premio' && regalo && (
        <div className="premio">
          <div>
            <h1>¡Es para ti!</h1>
            <Cupon r={{ ...regalo, gastado: 0 }} ahora={ahoraServidor()} />
            {regalo.mensaje && <p className="mensaje">{regalo.mensaje}</p>}
            <button type="button" className="boton ancho" onClick={() => router.replace(admin ? '/regalar' : `/regalos/${id}`)}>{admin ? 'Volver a los regalos' : 'Usar mi cupón'}</button>
          </div>
        </div>
      )}
    </main>
  )
}
