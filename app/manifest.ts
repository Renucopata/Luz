import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lo quiero', short_name: 'Lo quiero', description: 'Deseos, regalos y planes de Luz.', lang: 'es',
    start_url: '/', display: 'standalone', background_color: '#FF8126', theme_color: '#2B0A57',
    icons: [{ src: '/icon', sizes: '512x512', type: 'image/png' }],
  }
}
