'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Board } from '@/components/board/board'
import { nextPuzzle } from '@/components/puzzle/next-puzzle'
import { Notices } from '@/components/ui/notices'
import { PawnFile } from '@/components/ui/pawn-file'
import { useNow } from '@/components/ui/use-now'
import { startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import { dueCards } from '@/core/srs/review'
import { localDay } from '@/core/stats/day'
import { solvedOn } from '@/core/stats/themes'
import { useAppData } from '@/state/app-context'

export function Home() {
  const app = useAppData()
  const { attempts, cards, rating, rapid, settings } = app
  const now = useNow()
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const due = dueCards(cards, now).length
  const initial = useRef(app)

  useEffect(() => {
    let active = true
    nextPuzzle(initial.current, { mode: due > 0 ? 'revisao' : 'adaptativo' })
      .then((p) => active && setPuzzle(p))
      // Sem a prévia, o botão continua funcionando e a tela de treino explica a falha.
      .catch((cause: unknown) => console.error('Prévia indisponível', cause))
    return () => {
      active = false
    }
  }, [due])

  const position = puzzle && startPuzzle(puzzle)
  const href = due > 0 ? '/problemas/treino?modo=revisao' : `/problemas/treino${puzzle ? `?id=${puzzle.id}` : ''}`
  const rapidNow = settings.manualRapid ?? rapid.rapid

  return (
    <div className="gap-10 md:grid md:grid-cols-[minmax(0,min(36rem,calc(100dvh-9rem)))_minmax(16rem,1fr)]">
      <Link href={href} aria-label="Abrir o problema" className="block" draggable={false}>
        {position ? (
          <Board id="previa" drawable={false} fen={position.fen} orientation={position.playerColor} lastMove={position.lastMove} />
        ) : (
          <div className="moldura"><div className="aspect-square bg-feltro-claro" /></div>
        )}
      </Link>
      <div className="px-5 pt-4 md:px-0 md:pt-2">
        <h1 className="text-5xl md:text-6xl">Sua vez</h1>
        <p className="mt-1 max-w-prose leading-snug md:mt-2 md:text-xl">
          {due > 0
            ? `${due === 1 ? 'Um erro antigo voltou' : `${due} erros antigos voltaram`} para você acertar.`
            : position
              ? `${position.playerColor === 'white' ? 'Brancas' : 'Pretas'} jogam nesta posição, escolhida para o seu nível.`
              : 'Problemas escolhidos para o seu nível.'}
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
          <Link className="botao botao-principal" href={href}>{due > 0 ? 'Revisar erros' : 'Resolver este problema'}</Link>
          <Link className="botao botao-discreto" href="/problemas">Escolher um tema</Link>
        </div>
        <div className="mt-8"><PawnFile solved={solvedOn(attempts, localDay(now))} /></div>
        <dl className="mt-8 grid max-w-sm grid-cols-[1fr_auto] gap-y-1">
          <dt className="text-osso-fosco">Rating de problemas</dt>
          <dd className="font-bold">{Math.round(rating.rating)}</dd>
          <dt className="text-osso-fosco">Rapid no chess.com</dt>
          <dd className="font-bold">{rapidNow ?? 'sem dados'}</dd>
        </dl>
        <Notices now={now} />
      </div>
    </div>
  )
}
