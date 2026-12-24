'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { BlockStrip } from '@/components/daily/block-strip'
import { LessonPlayer } from '@/components/lesson/lesson-player'
import { DayBoard } from '@/components/progress/day-board'
import { PuzzleMessage, PuzzleSession } from '@/components/puzzle/puzzle-session'
import { useActiveClock } from '@/components/ui/use-active-clock'
import { useNow } from '@/components/ui/use-now'
import { LESSONS } from '@/content/lessons'
import {
  activeSession, addTime, type Block, closeBlock, currentBlock, type DailySession, finishItem, newSession,
} from '@/core/daily/session'
import { streak } from '@/core/daily/streak'
import { lessonOfTheDay, lessonThemes } from '@/core/lesson/recommend'
import { useAppData } from '@/state/app-context'
import { useStudy } from '@/state/use-study'

export function DailyTrainer() {
  const { sessions } = useAppData()
  // No dia seguinte, um app deixado aberto começa o treino novo.
  const { day } = activeSession(sessions, useNow())
  return <Training key={day} day={day} />
}

function Training({ day }: { day: string }) {
  const { sessions, changeSession } = useAppData()
  const saved = sessions.find((s) => s.day === day)
  const session = useMemo(() => saved ?? newSession(new Date(), day), [saved, day])
  const [saveFailed, setSaveFailed] = useState(false)
  const block = currentBlock(session)
  const [lessonOpen, setLessonOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  // A aula continua na tela quando os 5 minutos fecham o bloco: quem quiser termina o passo.
  if (block === 'aula' && !lessonOpen) setLessonOpen(true)
  const inLesson = lessonOpen && !ended

  const change = useCallback(async (update: (s: DailySession) => DailySession) => {
    try {
      const next = await changeSession(day, update)
      setSaveFailed(false)
      return next
    } catch (cause) {
      console.error('Falha ao salvar o treino do dia', cause)
      setSaveFailed(true)
      return null
    }
  }, [changeSession, day])

  const timed: Block | null = inLesson ? 'aula' : block
  useActiveClock((seconds) => {
    if (timed && !session.done[timed]) void change((s) => addTime(s, timed, seconds, new Date()))
  })

  const close = useCallback((b: Block) => change((s) => closeBlock(s, b, new Date())), [change])
  const warning = saveFailed && (
    <p role="alert" className="px-5 pb-3 text-erro md:px-0">O andamento do treino não foi salvo. Recarregue a página antes de continuar.</p>
  )

  if (inLesson) {
    return (
      <>
        <BlockStrip session={session} />
        {warning}
        {session.completedAt !== null && (
          <div role="status" className="mx-5 mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 bg-feltro-claro px-4 py-3 md:mx-0">
            <p className="flex-1 basis-60"><strong>Treino do dia completo.</strong> Siga com a aula ou pare aqui: ela continua amanhã.</p>
            <button type="button" className="botao botao-principal" onClick={() => setEnded(true)}>Encerrar</button>
          </div>
        )}
        <DailyLesson onFinished={() => void close('aula').then((s) => s && setEnded(true))} />
      </>
    )
  }
  if (block === null) return <Finished day={day} />
  return (
    <>
      <BlockStrip session={session} />
      {warning}
      <PuzzleSession
        key={block}
        mode={block === 'revisao' ? 'revisao' : 'adaptativo'}
        mixOwn={block === 'problemas'}
        title={block === 'revisao' ? 'Revisão de erros' : 'Problemas do seu nível'}
        onEmpty={block === 'revisao' ? () => void close('revisao') : undefined}
        onSolved={async () => {
          const next = await change((s) => finishItem(s, block, new Date()))
          return !next?.done[block]
        }}
        empty={
          <PuzzleMessage title="Sem problemas agora" text="Recarregue a página para tentar de novo.">
            <Link className="botao botao-principal" href="/">Voltar ao início</Link>
          </PuzzleMessage>
        }
      />
    </>
  )
}

function DailyLesson({ onFinished }: { onFinished: () => void }) {
  const { progress, rapid, weakness } = useStudy()
  // Escolhida uma vez: concluir a aula muda a recomendação, mas não a tela.
  const [lesson] = useState(() => {
    const infos = LESSONS.map((l) => ({ ...l, themes: lessonThemes(l) }))
    const chosen = lessonOfTheDay(infos, progress, rapid, weakness)
    return LESSONS.find((l) => l.id === chosen?.id)
  })
  return lesson ? <LessonPlayer lesson={lesson} onFinished={onFinished} /> : null
}

function Finished({ day }: { day: string }) {
  const { sessions } = useAppData()
  const completed = sessions.filter((s) => s.completedAt !== null).map((s) => s.day)
  const { current, longest } = streak(completed, day)
  return (
    <div className="px-5 py-10 md:px-0">
      <h1 className="text-5xl">Treino completo</h1>
      <p className="mt-3 max-w-prose text-xl">
        {current === 1 ? 'Primeiro dia da sequência. Volte amanhã para o segundo.' : `${current} dias seguidos.`}
        {current > 1 && current === longest && ' É a sua maior sequência.'}
      </p>
      <div className="mt-6"><DayBoard completed={completed} today={day} weeks={1} /></div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="botao botao-principal" href="/progresso">Ver o progresso</Link>
        <Link className="botao botao-discreto" href="/problemas/treino">Resolver mais problemas</Link>
      </div>
    </div>
  )
}
