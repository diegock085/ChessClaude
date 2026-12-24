'use client'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { nextPuzzle } from '@/components/puzzle/next-puzzle'
import { Solver } from '@/components/puzzle/solver'
import type { PuzzlesStep } from '@/core/lesson/types'
import type { Puzzle } from '@/core/puzzle/types'
import { useAppData } from '@/state/app-context'
import { Paragraphs } from './rich-text'
import type { StepProps } from './step-layout'

type View = { kind: 'intro' } | { kind: 'puzzle'; puzzle: Puzzle; turn: number } | { kind: 'error' }

export function PuzzlesView({ step, onDone, nextLabel }: StepProps<PuzzlesStep>) {
  const app = useAppData()
  const latest = useRef(app)
  const [view, setView] = useState<View>({ kind: 'intro' })
  const [loading, setLoading] = useState(false)
  // Antes da pintura: um clique logo após salvar já precisa encontrar os dados novos.
  useLayoutEffect(() => {
    latest.current = app
  }, [app])

  const load = useCallback(async (turn: number) => {
    if (turn > step.count) return onDone()
    setLoading(true)
    try {
      const puzzle = await nextPuzzle(latest.current, { mode: 'tema', theme: step.theme })
      if (!puzzle) return onDone()
      setView({ kind: 'puzzle', puzzle, turn })
      window.scrollTo({ top: 0 })
    } catch (cause) {
      console.error('Falha ao carregar os problemas da aula', cause)
      setView({ kind: 'error' })
    } finally {
      setLoading(false)
    }
  }, [onDone, step])

  if (view.kind === 'puzzle') {
    const title = `Problema ${view.turn} de ${step.count}`
    return <Solver key={view.turn} puzzle={view.puzzle} mode="tema" title={title} onNext={() => load(view.turn + 1)} nextLabel={view.turn === step.count ? nextLabel : undefined} />
  }
  return (
    <section className="px-5 pt-4 md:px-0">
      <h1 className="text-4xl">{step.title}</h1>
      <Paragraphs text={step.text} />
      {view.kind === 'error' && <p role="alert" className="mt-4 text-erro">Os problemas não carregaram. Confira sua conexão e tente de novo.</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" disabled={loading} onClick={() => load(1)}>
          {view.kind === 'error' ? 'Tentar de novo' : 'Começar os problemas'}
        </button>
        <button type="button" className="botao botao-discreto" onClick={onDone}>Pular</button>
      </div>
    </section>
  )
}
