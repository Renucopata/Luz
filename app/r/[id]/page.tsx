import type { Metadata } from 'next'
import { Sorpresa } from '@/components/Sorpresa'

export const metadata: Metadata = { title: 'Luz, tienes un regalo', description: 'Entra para abrirlo.' }

export default async function PaginaRegalo({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ qr?: string | string[] }> }) {
  const { id } = await params
  const { qr } = await searchParams
  return <Sorpresa id={id} clave={typeof qr === 'string' ? qr : undefined} />
}
