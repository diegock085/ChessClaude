'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Board } from '@/components/board/board'
import { BLOCK_DONE } from '@/components/daily/block-strip'
import { DayBoard } from '@/components/progress/day-board'
import { nextPuzzle } from '@/components/puzzle/next-puzzle'
import { Notices } from '@/components/ui/notices'
import { useNow } from '@/components/ui/use-now'
import type { LessonInfo } from '@/content/lessons/info'
import { activeSession, type Block, closeBlock, targets } from '@/core/daily/session'
import { streak } from '@/core/daily/streak'
import { lessonOfTheDay } from '@/core/lesson/recommend'
import { untried } from '@/core/mining/queue'
import { startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import { dueCards } from '@/core/srs/review'
import { useAppData } from '@/state/app-context'
import { useStudy } from '@/state/use-study'

export function Home({ lessons }: { lessons: LessonInfo[] }) {
  const app = useAppData()
  const { cards, sessions } = app
  const study = useStudy()
  const now = useNow()
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const due = dueCards(cards, now).length
  const initial = useRef(app)

  useEffect(() => {
    let active = true
    nextPuzzle(initial.current, { mode: 'adaptativo' })
      .then((p) => active && setPuzzle(p))
      // Sem a prévia, o botão continua funcionando e a tela de treino explica a falha.
      .catch((cause: unknown) => console.error('Prévia indisponível', cause))
    return () => {
      active = false
    }
  }, [])

  const session = activeSession(sessions, now)
  const completed = sessions.filter((s) => s.completedAt !== null).map((s) => s.day)
  const { current } = streak(completed, session.day)
  const complete = session.completedAt !== null
  const started = session.done.revisao || session.seconds.revisao > 0
  const lesson = lessonOfTheDay(lessons, study.progress, study.rapid, study.weakness)
  // Com a fila vazia, a lista já mostra os minutos extras dos problemas.
  const goal = targets(due === 0 && !session.done.revisao ? closeBlock(session, 'revisao', now) : session)
  const plan: { block: Block; text: string }[] = [
    { block: 'revisao', text: due === 0 ? (session.seconds.revisao > 0 ? 'Revisão de erros' : 'Revisão em dia') : due === 1 ? 'Rever 1 erro' : `Rever ${due} erros` },
    { block: 'problemas', text: untried(app.ownPuzzles, app.attempts).length > 0 ? 'Problemas, com erros das suas partidas' : 'Problemas do seu nível' },
    { block: 'aula', text: lesson ? `Aula: ${lesson.title}` : 'Aula' },
  ]

  const position = puzzle && startPuzzle(puzzle)
  const puzzleHref = `/problemas/treino${puzzle ? `?id=${puzzle.id}` : ''}`

  return (
    <div className="gap-10 md:grid md:grid-cols-[minmax(0,min(36rem,calc(100dvh-9rem)))_minmax(16rem,1fr)]">
      <div className="px-5 pt-6 md:order-2 md:px-0 md:pt-2">
        <h1 className="text-5xl md:text-6xl">{complete ? 'Feito por hoje' : 'Sua vez'}</h1>
        <p className="mt-1 max-w-prose leading-snug md:mt-2 md:text-xl">
          {complete
            ? `Treino completo. ${current === 1 ? 'A sequência começou.' : `São ${current} dias seguidos.`}`
            : current > 0
              ? `Treine 15 minutos para chegar a ${current + 1} dias seguidos.`
              : 'Quinze minutos, três partes. Complete todas para começar uma sequência.'}
        </p>
        {!complete && (
          <ul className="mt-4 max-w-sm">
            {plan.map(({ block, text }) => {
              const skip = block === 'revisao' && due === 0 && session.seconds.revisao === 0
              return (
                <li key={block} className="flex justify-between gap-4 border-b border-feltro-linha py-1.5">
                  <span className={session.done[block] || skip ? 'text-osso-fosco' : ''}>{text}</span>
                  {!skip && <span className="whitespace-nowrap text-osso-fosco">{session.done[block] ? BLOCK_DONE[block] : `${Math.round(goal[block] / 60)} min`}</span>}
                </li>
              )
            })}
          </ul>
        )}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
          {complete
            ? <Link className="botao botao-principal" href="/problemas/treino">Resolver mais problemas</Link>
            : <Link className="botao botao-principal" href="/treino">{started ? 'Continuar o treino' : 'Começar o treino'}</Link>}
        </div>
        <div className="mt-8"><DayBoard completed={completed} today={session.day} weeks={1} /></div>
        <Notices now={now} />
      </div>
      <div className="mt-8 md:order-1 md:mt-0">
        <Link href={puzzleHref} aria-label="Abrir o problema" className="block" draggable={false}>
          {position ? (
            <Board id="previa" drawable={false} fen={position.fen} orientation={position.playerColor} lastMove={position.lastMove} />
          ) : (
            <div className="moldura"><div className="aspect-square bg-feltro-claro" /></div>
          )}
        </Link>
        <p className="px-5 py-3 md:px-0">
          {position && `${position.playerColor === 'white' ? 'Brancas' : 'Pretas'} jogam. `}
          <Link className="elo" href={puzzleHref}>Resolver este problema</Link>
        </p>
      </div>
    </div>
  )
}
