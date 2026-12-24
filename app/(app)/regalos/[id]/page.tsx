'use client'
import { ShoppingBag } from '@phosphor-icons/react'
import Link from 'next/link'
import { use, useState, type FormEvent } from 'react'
import { Cupon } from '@/components/Regalos'
import { Borrar, Vacio } from '@/components/ui'
import { avisar, fechaCorta, hacer, pedir, recargar, useAhora, useEstado } from '@/lib/cliente'
import { aCentavos, bs, estadoRegalo } from '@/lib/reglas'
import { categoria } from '@/lib/categorias'
import { estiloPapel } from '@/lib/papeles'

export default function DetalleCupon({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { estado } = useEstado()
  const ahora = useAhora(10000)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  if (!estado) return null
  const volver = estado.rol === 'admin' ? '/regalar' : '/regalos'
  const r = estado.regalos.find((x) => x.id === id)
  if (!r || r.cerrado || !r.abiertoEn)
    return (
      <main className="hoja">
        <Vacio icono={<ShoppingBag weight="fill" />} titulo={r ? 'Primero hay que abrirlo' : 'Este regalo ya no existe'}>
          <Link className="boton" href={r && estado.rol === 'luz' ? `/r/${id}` : volver}>{r && estado.rol === 'luz' ? 'Ir a abrirlo' : 'Volver a los regalos'}</Link>
        </Vacio>
      </main>
    )
  const queda = r.monto - r.gastado
  const activo = estadoRegalo(r, ahora) === 'activo'

  async function anotar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = e.currentTarget
    const d = new FormData(f)
    const precio = aCentavos(String(d.get('precio')))
    if (!precio) return setError('Escribe el precio en números, por ejemplo 45 o 45,50.')
    if (precio > queda) return setError(`No alcanza: te quedan ${bs(queda)}.`)
    setOcupado(true)
    setError('')
    try {
      await pedir(`/api/regalos/${id}/compras`, 'POST', { nombre: d.get('nombre'), precio })
      f.reset()
      avisar(precio === queda ? '¡Lo usaste todito!' : `Te quedan ${bs(queda - precio)}`)
      await recargar()
    } catch (x) {
      setError((x as Error).message)
    }
    setOcupado(false)
  }

  return (
    <>
      <div className="cabecera" style={{ ...estiloPapel(categoria(r.categoria).papel), paddingBottom: '2.4rem' }}>
        <Link className="ficha" href={volver}>Volver</Link>
      </div>
      <main className="hoja pila" style={{ alignContent: 'start' }}>
        <h1 className="oculto">Cupón de {r.titulo}</h1>
        <Cupon r={r} ahora={ahora} admin={estado.rol === 'admin'} />
        {r.mensaje && <p className="mensaje">{r.mensaje}</p>}
        {activo && (
          <form className="panel" onSubmit={anotar}>
            <h2>{estado.rol === 'admin' ? 'Anota una compra' : 'Anota lo que compraste'}</h2>
            <label className="campo"><span>¿Qué fue?</span><input name="nombre" required maxLength={100} autoComplete="off" placeholder="Polera rosada" /></label>
            <label className="campo"><span>Precio en Bs</span><input name="precio" required inputMode="decimal" autoComplete="off" placeholder="45" /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boton ancho" disabled={ocupado}><ShoppingBag weight="fill" />{ocupado ? 'Descontando…' : 'Descontar del cupón'}</button>
          </form>
        )}
        {r.compras.length > 0 && (
          <section className="panel">
            <h2>{estado.rol === 'admin' ? 'Lo que compró' : 'Lo que compraste'}</h2>
            <ul className="compras">
              {r.compras.map((x) => (
                <li key={x.id}>
                  <span>{x.nombre}<small className="suave" style={{ display: 'block' }}>{fechaCorta(x.creadoEn)}</small></span>
                  <b>{bs(x.precio)}</b>
                  <Borrar chico que={x.nombre} alBorrar={() => hacer(`/api/compras/${x.id}`, 'DELETE', undefined, `Se devolvieron ${bs(x.precio)}`)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  )
}
