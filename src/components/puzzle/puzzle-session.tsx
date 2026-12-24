'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Puzzle, PuzzleMode } from '@/core/puzzle/types'
import { useAppData } from '@/state/app-context'
import { nextPuzzle } from './next-puzzle'
import { Solver } from './solver'

type View = { kind: 'loading' } | { kind: 'error' } | { kind: 'empty' } | { kind: 'puzzle'; puzzle: Puzzle; turn: number }

interface PuzzleSessionProps {
  mode: PuzzleMode
  title: string
  theme?: string
  firstId?: string
  /** O que mostrar quando não há mais problemas. */
  empty: React.ReactNode
  onEmpty?: () => void
  /** Chamado depois de cada problema. Devolve false para parar por aqui. */
  onSolved?: () => Promise<boolean>
}

/** Um problema após o outro, no modo escolhido. */
export function PuzzleSession({ mode, title, theme, firstId, empty, onEmpty, onSolved }: PuzzleSessionProps) {
  const app = useAppData()
  const latest = useRef({ app, onEmpty })
  const turn = useRef(0)
  const [view, setView] = useState<View>({ kind: 'loading' })

  // Antes da pintura: um clique logo após salvar já precisa encontrar os dados novos.
  useLayoutEffect(() => {
    latest.current = { app, onEmpty }
  }, [app, onEmpty])

  const load = useCallback(
    async (id?: string) => {
      try {
        const puzzle = await nextPuzzle(latest.current.app, { mode, theme, id })
        setView(puzzle ? { kind: 'puzzle', puzzle, turn: ++turn.current } : { kind: 'empty' })
        window.scrollTo({ top: 0 })
        if (!puzzle) latest.current.onEmpty?.()
      } catch (cause) {
        console.error('Falha ao carregar problemas', cause)
        setView({ kind: 'error' })
      }
    },
    [mode, theme],
  )

  useEffect(() => {
    void load(firstId)
  }, [load, firstId])

  if (view.kind === 'loading') return <p className="px-5 py-10 text-osso-fosco">Escolhendo um problema…</p>
  if (view.kind === 'empty') return empty
  if (view.kind === 'error') {
    return (
      <PuzzleMessage title="Os problemas não carregaram" text="Confira sua conexão e tente de novo.">
        <button type="button" className="botao botao-principal" onClick={() => load()}>Tentar de novo</button>
      </PuzzleMessage>
    )
  }
  const next = async () => {
    if (!onSolved || (await onSolved())) await load()
  }
  return <Solver key={view.turn} puzzle={view.puzzle} mode={mode} title={title} onNext={next} />
}

export function PuzzleMessage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-10 md:px-0">
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 mb-6 max-w-prose text-osso-fosco">{text}</p>
      {children}
    </div>
  )
}
