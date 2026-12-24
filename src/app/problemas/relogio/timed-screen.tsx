'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import type { Puzzle } from '@/core/puzzle/types'
import { best, DURATIONS, isRecord, MAX_MISTAKES, type Minutes, type Run, targetAt } from '@/core/timed/run'
import { saveTimedRun } from '@/services/storage/repo'
import { puzzleLoader, useAppData } from '@/state/app-context'
import { Race } from './race'

type View =
  | { kind: 'menu' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'race'; minutes: Minutes; pool: Puzzle[] }
  | { kind: 'done'; run: Run; record: boolean; saved: boolean }

export function TimedScreen() {
  const { db, rating, timedRuns, refresh } = useAppData()
  const [view, setView] = useState<View>({ kind: 'menu' })

  async function start(minutes: Minutes) {
    setView({ kind: 'loading' })
    try {
      // O relógio só começa com os problemas já na tela.
      const pool = await puzzleLoader.pool(targetAt(rating.rating, 0))
      setView(pool.length > 0 ? { kind: 'race', minutes, pool } : { kind: 'error' })
      window.scrollTo({ top: 0 })
    } catch (cause) {
      console.error('Falha ao carregar problemas', cause)
      setView({ kind: 'error' })
    }
  }

  const finish = useCallback(async (run: Run, attemptsSaved: boolean) => {
    const { minutes, score, mistakes, end } = run
    const record = isRecord(timedRuns, minutes, score)
    let saved = attemptsSaved
    try {
      if (end) await saveTimedRun(db, { at: Date.now(), minutes, score, mistakes, end })
      await refresh()
    } catch (cause) {
      console.error('Falha ao salvar a rodada', cause)
      saved = false
    }
    // Sem `end`, a pessoa parou antes: a rodada não conta.
    setView(end ? { kind: 'done', run, record, saved } : { kind: 'menu' })
  }, [db, refresh, timedRuns])

  if (view.kind === 'race') return <Race minutes={view.minutes} firstPool={view.pool} rating={rating.rating} onEnd={finish} />
  if (view.kind === 'loading') return <p role="status" className="px-5 py-10 text-osso-fosco">Separando os problemas…</p>
  return (
    <div className="px-5 pt-8 md:px-0 md:pt-4">
      {view.kind === 'done' ? <Result {...view} /> : (
        <>
          <h1 className="text-5xl">Contra o relógio</h1>
          <p className="mt-3 max-w-prose text-xl">
            Resolva quantos puder. Os problemas começam fáceis e ficam mais difíceis. No terceiro erro, a rodada acaba.
          </p>
          <p className="mt-2 max-w-prose text-osso-fosco">Seu rating não muda, e os erros vão para a revisão. O relógio continua se você trocar de app ou de aba.</p>
        </>
      )}
      {view.kind === 'error' && <p role="alert" className="mt-4 text-erro">Os problemas não carregaram. Confira sua conexão e tente de novo.</p>}
      <ul className="mt-8 grid max-w-xl gap-4 sm:grid-cols-2">
        {DURATIONS.map((minutes) => (
          <li key={minutes}>
            <button type="button" className={`botao w-full ${minutes === (view.kind === 'done' ? view.run.minutes : DURATIONS[0]) ? 'botao-principal' : 'botao-discreto'}`} onClick={() => start(minutes)}>
              Jogar {minutes} minutos
            </button>
            <p className="mt-2 text-osso-fosco">{best(timedRuns, minutes) === null ? 'Sem recorde ainda' : `Recorde: ${best(timedRuns, minutes)}`}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8"><Link className="elo" href="/problemas">Voltar aos problemas</Link></p>
    </div>
  )
}

function Result({ run, record, saved }: { run: Run; record: boolean; saved: boolean }) {
  const { score, mistakes, end } = run
  return (
    <div role="status">
      <h1 className="text-5xl">{score === 1 ? '1 problema resolvido' : `${score} problemas resolvidos`}</h1>
      {record && <p className="mt-2 text-2xl font-bold text-certo">Novo recorde de {run.minutes} minutos.</p>}
      <p className="mt-2 max-w-prose text-xl">
        {end === 'tempo' ? 'O tempo acabou.' : `A rodada acabou no erro número ${MAX_MISTAKES}.`}
        {mistakes > 0 && saved && ` ${mistakes === 1 ? 'O problema que você errou volta' : 'Os problemas que você errou voltam'} na revisão de amanhã.`}
      </p>
      {!saved && <p role="alert" className="mt-3 text-erro">Parte desta rodada não foi salva. Exporte um backup em Ajustes e recarregue a página.</p>}
    </div>
  )
}
