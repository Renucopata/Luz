import { notFound } from 'next/navigation'
import { Lista } from '@/components/Lista'
import type { TipoLista } from '@/lib/tipos'

export default async function Plan({ params }: { params: Promise<{ tipo: string }> }) {
  const { tipo } = await params
  if (!['pelicula', 'lugar', 'evento'].includes(tipo)) notFound()
  return <Lista key={tipo} tipo={tipo as TipoLista} />
}
