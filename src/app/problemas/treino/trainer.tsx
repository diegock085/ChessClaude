'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { nextPuzzle } from '@/components/puzzle/next-puzzle'
import { Solver } from '@/components/puzzle/solver'
import { themeName } from '@/core/puzzle/theme-list'
import type { Puzzle, PuzzleMode } from '@/core/puzzle/types'
import { useAppData } from '@/state/app-context'

type View = { kind: 'loading' } | { kind: 'error' } | { kind: 'empty' } | { kind: 'puzzle'; puzzle: Puzzle; turn: number }

export function Trainer() {
  const params = useSearchParams()
  const theme = params.get('tema') ?? undefined
  const requested = params.get('modo')
  const mode: PuzzleMode = requested === 'revisao' ? 'revisao' : theme && themeName(theme) ? 'tema' : 'adaptativo'
  // A chave recomeça o treino quando o modo ou o tema muda.
  return <Session key={`${mode}/${theme}`} mode={mode} theme={theme} firstId={params.get('id') ?? undefined} />
}

function Session({ mode, theme, firstId }: { mode: PuzzleMode; theme?: string; firstId?: string }) {
  const app = useAppData()
  const latest = useRef(app)
  const turn = useRef(0)
  const [view, setView] = useState<View>({ kind: 'loading' })

  useEffect(() => {
    latest.current = app
  }, [app])

  const load = useCallback(
    async (id?: string) => {
      try {
        const puzzle = await nextPuzzle(latest.current, { mode, theme, id })
        setView(puzzle ? { kind: 'puzzle', puzzle, turn: ++turn.current } : { kind: 'empty' })
        window.scrollTo({ top: 0 })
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
  if (view.kind === 'error') {
    return (
      <Message title="Os problemas não carregaram" text="Confira sua conexão e tente de novo.">
        <button type="button" className="botao botao-principal" onClick={() => load()}>Tentar de novo</button>
      </Message>
    )
  }
  if (view.kind === 'empty') {
    return mode === 'revisao' ? (
      <Message title="Revisão em dia" text="Seus próximos erros voltam nos dias certos. Aproveite para resolver problemas novos.">
        <Link className="botao botao-principal" href="/problemas/treino">Resolver problemas</Link>
      </Message>
    ) : (
      <Message title="Nenhum problema deste tema" text="Escolha outro tema para continuar.">
        <Link className="botao botao-principal" href="/problemas">Ver temas</Link>
      </Message>
    )
  }
  const title = mode === 'revisao' ? 'Revisão de erros' : mode === 'tema' ? (themeName(theme ?? '') ?? '') : 'Problemas do seu nível'
  return <Solver key={view.turn} puzzle={view.puzzle} mode={mode} title={title} onNext={() => load()} />
}

function Message({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-10 md:px-0">
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-3 mb-6 max-w-prose text-osso-fosco">{text}</p>
      {children}
    </div>
  )
}
