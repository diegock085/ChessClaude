'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { useNow } from '@/components/ui/use-now'
import { THEME_GROUPS } from '@/core/puzzle/theme-list'
import { dueCards } from '@/core/srs/review'
import { themeStats } from '@/core/stats/themes'
import { useAppData } from '@/state/app-context'

export function PuzzleHub() {
  const { attempts, cards, rating } = useAppData()
  const now = useNow()
  const due = dueCards(cards, now).length
  const stats = useMemo(() => themeStats(attempts), [attempts])
  return (
    <div className="px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Problemas</h1>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link className="botao botao-principal" href="/problemas/treino">Resolver no meu nível ({Math.round(rating.rating)})</Link>
        <Link className="botao botao-discreto" href="/problemas/treino?modo=revisao">
          {due === 0 ? 'Revisão em dia' : due === 1 ? 'Revisar 1 erro' : `Revisar ${due} erros`}
        </Link>
        <Link className="botao botao-discreto" href="/problemas/relogio">Contra o relógio</Link>
        <Link className="botao botao-discreto" href="/problemas/partidas">Minhas partidas</Link>
      </div>
      <p className="mt-3 max-w-prose text-osso-fosco">
        O rating de problemas usa outra escala e não se compara ao do chess.com. Treinos por tema não o alteram.
      </p>
      {THEME_GROUPS.map((group) => (
        <section key={group.title} className="mt-10">
          <h2 className="text-3xl">{group.title}</h2>
          <ul className="mt-3 grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {group.themes.map((theme) => {
              const s = stats.get(theme.id)
              return (
                <li key={theme.id} className="border-b border-feltro-linha">
                  <Link href={`/problemas/treino?tema=${theme.id}`} className="group block h-full py-3">
                    <span className="flex justify-between gap-3">
                      <span className="font-bold group-hover:text-buxo">{theme.name}</span>
                      {s && <span className="text-osso-fosco">{s.correct} de {s.attempts}</span>}
                    </span>
                    <span className="block leading-snug text-osso-fosco">{theme.hint}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
