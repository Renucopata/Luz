import type { Metadata, Viewport } from 'next'
import { Bagel_Fat_One, Gabarito } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const bagel = Bagel_Fat_One({ weight: '400', subsets: ['latin'], variable: '--bagel' })
const gabarito = Gabarito({ subsets: ['latin'], variable: '--gabarito' })

export const metadata: Metadata = {
  title: 'Lo quiero',
  description: 'Deseos, regalos y planes de Luz.',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'Lo quiero', statusBarStyle: 'default' },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2B0A57' }

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${bagel.variable} ${gabarito.variable}`}>
      <body>{children}</body>
    </html>
  )
}
