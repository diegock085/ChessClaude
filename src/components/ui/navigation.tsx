'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SITE_NAME } from '@/site'

const LINKS = [
  { href: '/', label: 'Início' },
  { href: '/aulas', label: 'Aulas' },
  { href: '/problemas', label: 'Problemas' },
  { href: '/progresso', label: 'Progresso' },
  { href: '/ajustes', label: 'Ajustes' },
]

export function Navigation() {
  const path = usePathname()
  return (
    <header className="mx-auto max-w-6xl md:flex md:items-center md:justify-between md:px-8 md:py-6">
      <Link href="/" className="hidden font-titulo text-2xl font-semibold md:block">
        {SITE_NAME}
      </Link>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 bg-feltro-fundo pb-[env(safe-area-inset-bottom)] md:static md:bg-transparent md:pb-0"
      >
        <ul className="flex md:gap-2">
          {LINKS.map(({ href, label }) => {
            const current = href === '/' ? path === '/' || path === '/treino' : path.startsWith(href)
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className="flex min-h-16 items-center justify-center px-1 text-base text-osso-fosco hover:text-osso aria-[current=page]:font-bold aria-[current=page]:text-buxo md:min-h-11 md:px-4 md:text-lg"
                >
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
