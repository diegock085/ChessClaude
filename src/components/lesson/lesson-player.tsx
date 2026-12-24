'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import type { Lesson, LessonStep } from '@/core/lesson/types'
import { saveLessonStep } from '@/services/storage/repo'
import { useAppData } from '@/state/app-context'
import { EngineView } from './engine-step'
import { ExplainView } from './explain-step'
import { PlayView } from './play-step'
import { PuzzlesView } from './puzzles-step'

function StepView({ step, ...props }: { step: LessonStep; onDone: () => void; nextLabel: string }) {
  switch (step.kind) {
    case 'explain': return <ExplainView step={step} {...props} />
    case 'play': return <PlayView step={step} {...props} />
    case 'puzzles': return <PuzzlesView step={step} {...props} />
    case 'engine': return <EngineView step={step} {...props} />
  }
}

export function LessonPlayer({ lesson, onFinished }: { lesson: Lesson; onFinished?: () => void }) {
  const { db, lessons, refresh } = useAppData()
  const total = lesson.steps.length
  const [index, setIndex] = useState(() => Math.min(lessons.find((l) => l.id === lesson.id)?.step ?? 0, total - 1))
  const [finished, setFinished] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const save = useCallback(async (step: number, completed: boolean) => {
    try {
      await saveLessonStep(db, lesson.id, step, completed, new Date())
      await refresh()
      setSaveFailed(false)
    } catch (cause) {
      console.error('Falha ao salvar a aula', cause)
      setSaveFailed(true)
    }
  }, [db, lesson.id, refresh])

  const go = useCallback((to: number) => {
    const end = to >= total
    setFinished(end)
    // Aula concluída recomeça do início na próxima visita.
    setIndex(end ? 0 : to)
    void save(end ? 0 : to, end).then(() => end && onFinished?.())
    window.scrollTo({ top: 0 })
  }, [onFinished, save, total])
  const next = useCallback(() => go(index + 1), [go, index])

  const step = lesson.steps[index]
  const warning = saveFailed && <p role="alert" className="px-5 pt-3 text-erro md:px-0">O andamento da aula não foi salvo. Recarregue a página antes de continuar.</p>
  if (finished || !step) {
    return (
      <div className="px-5 py-10 md:px-0">
        {warning}
        <h1 className="text-5xl">Aula concluída</h1>
        <p className="mt-3 max-w-prose">{lesson.title}: feita. Os problemas que você errou voltam na revisão.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="botao botao-principal" href="/aulas">Ver as aulas</Link>
          <button type="button" className="botao botao-discreto" onClick={() => go(0)}>Rever do início</button>
        </div>
      </div>
    )
  }
  return (
    <>
      <div className="flex items-center gap-4 px-5 py-2 text-osso-fosco md:px-0 md:pt-0 md:pb-4">
        <Link className="elo" href="/aulas">Aulas</Link>
        <progress className="passos flex-1 md:max-w-xs" max={total} value={index + 1} aria-label="Andamento da aula" />
        <span>Passo {index + 1} de {total}</span>
        <button type="button" className="min-h-11 disabled:opacity-40" disabled={index === 0} onClick={() => go(index - 1)}>Anterior</button>
      </div>
      {warning}
      <StepView key={index} step={step} onDone={next} nextLabel={index === total - 1 ? 'Concluir a aula' : 'Próximo passo'} />
    </>
  )
}
