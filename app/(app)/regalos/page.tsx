'use client'
import { Gift } from '@phosphor-icons/react'
import Link from 'next/link'
import { Cupon, Falta } from '@/components/Regalos'
import { Cabecera, Paquete, Vacio } from '@/components/ui'
import { fechaCorta, useAhora, useEstado } from '@/lib/cliente'
import { papelDeId } from '@/lib/papeles'
import { estadoRegalo } from '@/lib/reglas'
import type { Regalo } from '@/lib/tipos'

export default function Regalos() {
  const { estado } = useEstado()
  const ahora = useAhora()
  if (!estado) return null
  const con = (...es: string[]) => estado.regalos.filter((r) => es.includes(estadoRegalo(r, ahora)))
  const cerrados = [...con('listo'), ...con('programado')]
  const activos = con('activo') as Regalo[]
  const pasados = con('agotado', 'vencido')

  return (
    <>
      <Cabecera papel="lunares" titulo="Mis regalos" />
      <main className="hoja">
        {!estado.regalos.length && (
          <Vacio icono={<Gift weight="fill" />} titulo="Aún no hay regalos"><p>Cuando llegue uno, lo vas a encontrar aquí envuelto y todo.</p></Vacio>
        )}
        {cerrados.length > 0 && (
          <section>
            <h2 style={{ marginBottom: '0.8rem' }}>Por abrir</h2>
            <div className="dos">
              {cerrados.map((r) => {
                const listo = estadoRegalo(r, ahora) === 'listo'
                return (
                  <Link key={r.id} className="cerrado" href={`/r/${r.id}`}>
                    <Paquete papel={papelDeId(r.id)} espera={listo} />
                    <span>
                      {listo ? '¡Ábrelo ya!' : <>Se abre en <Falta hasta={r.abreEn!} ahora={ahora} /></>}
                      {listo && r.venceEn && <small className="suave" style={{ display: 'block' }}>Vence el {fechaCorta(r.venceEn)}</small>}
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
        {activos.length > 0 && (
          <section>
            <h2 className="titulo-grupo">Para gastar</h2>
            <div className="pila">{activos.map((r) => <Cupon key={r.id} r={r} ahora={ahora} chico href={`/regalos/${r.id}`} />)}</div>
          </section>
        )}
        {pasados.length > 0 && (
          <section>
            <h2 className="titulo-grupo">Terminados</h2>
            <div className="pila">
              {pasados.map((r) => r.cerrado || !r.abiertoEn
                ? <p key={r.id} className="panel">Un regalo que venció sin abrirse el {fechaCorta(r.venceEn!)}.</p>
                : <Cupon key={r.id} r={r} ahora={ahora} chico href={`/regalos/${r.id}`} />)}
            </div>
          </section>
        )}
      </main>
    </>
  )
}
