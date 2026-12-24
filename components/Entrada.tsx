'use client'
import { Gift } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { pedir, recargar } from '@/lib/cliente'
import { estiloPapel } from '@/lib/papeles'

export function Entrada({ admin, titulo }: { admin?: boolean; titulo: string }) {
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      await pedir('/api/entrar', 'POST', { ...Object.fromEntries(new FormData(e.currentTarget)), admin })
      await recargar()
    } catch (x) {
      setError((x as Error).message)
      setOcupado(false)
    }
  }

  return (
    <main className="entrada" style={estiloPapel(admin ? 'rombos' : 'aguayo')}>
      <div className="caja"><div className="etiqueta"><h1>{titulo}</h1></div></div>
      <form className="tarjeta-form" onSubmit={entrar}>
        <label className="campo">
          <span>{admin ? 'Tu PIN' : 'Nuestro PIN'}</span>
          <input name="pin" type="password" inputMode="numeric" autoComplete="off" required placeholder={admin ? 'Solo tú lo sabes' : 'La fecha más linda, 8 números'} />
        </label>
        {!admin && (
          <label className="campo">
            <span>Palabra clave</span>
            <input name="palabra" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required placeholder="¿Cuánto te quiero?" />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton ancho" disabled={ocupado}><Gift weight="fill" />{ocupado ? 'Abriendo…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
