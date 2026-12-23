import type { MetadataRoute } from 'next'
import { SITE_NAME } from '@/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    lang: 'pt-BR',
    start_url: '/',
    display: 'standalone',
    background_color: '#12292e',
    theme_color: '#12292e',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
