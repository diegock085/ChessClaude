import type { Metadata, Viewport } from 'next'
import { Alegreya_Sans, Grenze } from 'next/font/google'
import { Navigation } from '@/components/ui/navigation'
import { AppProvider } from '@/state/app-context'
import { SITE_NAME } from '@/site'
import './globals.css'

const grenze = Grenze({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-grenze' })
const alegreyaSans = Alegreya_Sans({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-alegreya-sans' })

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: 'Treino diário de xadrez: problemas do seu nível e revisão dos seus erros.',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = { themeColor: '#12292e', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${grenze.variable} ${alegreyaSans.variable}`}>
      <body className="pt-[env(safe-area-inset-top)] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <AppProvider>
          <Navigation />
          <main className="mx-auto w-full max-w-6xl md:px-8">{children}</main>
        </AppProvider>
      </body>
    </html>
  )
}
