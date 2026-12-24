import Link from 'next/link'

export default function NoExiste() {
  return (
    <main className="espera-pagina" style={{ background: 'var(--rosa)' }}>
      <div className="panel"><h1>Aquí no hay nada envuelto</h1><Link className="boton ancho" href="/">Ir al inicio</Link></div>
    </main>
  )
}
