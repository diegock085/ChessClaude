'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Board } from '@/components/board/board'
import { type SolverResult, useSolver } from '@/components/puzzle/use-solver'
import { useSound } from '@/components/ui/use-sound'
import { pickAround } from '@/core/puzzle/select'
import { startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import { answer, expire, formatClock, MAX_MISTAKES, type Minutes, remaining, type Run, startRun, targetAt } from '@/core/timed/run'
import { recordAttempt } from '@/services/storage/repo'
import { puzzleLoader, useAppData } from '@/state/app-context'

interface RaceProps {
  minutes: Minutes
  firstPool: Puzzle[]
  rating: number
  /** `run.end` nulo significa que a pessoa parou antes do fim. */
  onEnd: (run: Run, attemptsSaved: boolean) => void
}

const NEXT_DELAY = { right: 250, wrong: 700 }

export function Race({ minutes, firstPool, rating, onEnd }: RaceProps) {
  const { db, attempts } = useAppData()
  const pool = useRef(firstPool)
  const used = useRef(new Set<string>())
  const saves = useRef<Promise<boolean>[]>([])
  const [seen] = useState(() => new Set(attempts.map((a) => a.puzzleId)))
  const [run, setRun] = useState(() => startRun(minutes, Date.now()))
  const [turn, setTurn] = useState(() => ({ number: 0, puzzle: pick(firstPool, new Set(), seen, targetAt(rating, 0)) }))
  const [answered, setAnswered] = useState<'right' | 'wrong' | null>(null)
  const ended = useRef(false)

  const close = useCallback(async (final: Run) => {
    if (ended.current) return
    ended.current = true
    onEnd(final, (await Promise.all(saves.current)).every(Boolean))
  }, [onEnd])

  useEffect(() => {
    if (run.end !== null) void close(run)
  }, [run, close])

  // Baixa antes a faixa do próximo problema. Se falhar, a rodada segue com os que já tem.
  useEffect(() => {
    let active = true
    puzzleLoader.pool(targetAt(rating, turn.number + 1)).then(
      (next) => { if (active && next.length > 0) pool.current = next },
      (cause: unknown) => console.error('Próxima faixa indisponível', cause),
    )
    return () => { active = false }
  }, [rating, turn.number])

  const onResult = useCallback((result: SolverResult) => {
    const now = new Date()
    const next = answer(run, result.correct, now.getTime())
    setRun(next)
    // Resposta depois do tempo não vale, então também não vira tentativa.
    if (next.score === run.score && next.mistakes === run.mistakes) return
    setAnswered(result.correct ? 'right' : 'wrong')
    saves.current.push(recordAttempt(db, { ...result, puzzle: turn.puzzle, mode: 'relogio', now }).then(
      () => true,
      (cause: unknown) => {
        console.error('Falha ao salvar a tentativa', cause)
        return false
      },
    ))
  }, [db, run, turn.puzzle])

  useEffect(() => {
    if (!answered || run.end !== null) return
    const timer = setTimeout(() => {
      used.current.add(turn.puzzle.id)
      const number = turn.number + 1
      setTurn({ number, puzzle: pick(pool.current, used.current, seen, targetAt(rating, number)) })
      setAnswered(null)
    }, NEXT_DELAY[answered])
    return () => clearTimeout(timer)
  }, [answered, run.end, turn, rating, seen])

  const onExpire = useCallback(() => setRun((r) => expire(r, Date.now())), [])
  const white = startPuzzle(turn.puzzle).playerColor === 'white'

  return (
    <div className="gap-10 md:grid md:grid-cols-[minmax(0,min(36rem,calc(100dvh-9rem)))_minmax(16rem,1fr)]">
      <section className="grid grid-cols-[auto_1fr_auto] items-center gap-x-5 px-5 py-3 md:order-2 md:block md:px-0 md:pt-2" aria-label="Rodada">
        <Clock run={run} onExpire={onExpire} />
        <p className="leading-tight md:mt-4 md:text-2xl">
          <strong>{run.score}</strong> {run.score === 1 ? 'resolvido' : 'resolvidos'}
          <span className="block text-base text-osso-fosco md:text-lg">{run.mistakes} de {MAX_MISTAKES} erros</span>
        </p>
        <button type="button" className="botao botao-discreto md:order-last md:mt-6" onClick={() => void close(run)}>Parar</button>
        <h1 aria-live="polite" className={`col-span-3 mt-2 text-3xl md:mt-6 md:text-4xl ${answered === 'wrong' ? 'text-erro' : answered ? 'text-certo' : ''}`}>
          {answered === 'wrong' ? 'Não era esse.' : answered ? 'Resolvido.' : white ? 'Brancas jogam.' : 'Pretas jogam.'}
        </h1>
      </section>
      <div className="md:order-1">
        <RaceBoard key={turn.number} puzzle={turn.puzzle} locked={answered !== null || run.end !== null} onResult={onResult} />
      </div>
    </div>
  )
}

/** Prefere problemas inéditos e não repete nenhum na rodada, a não ser que acabem. */
function pick(pool: readonly Puzzle[], used: ReadonlySet<string>, seen: ReadonlySet<string>, target: number): Puzzle {
  const fresh = pool.filter((p) => !used.has(p.id))
  const chosen = pickAround(fresh.length > 0 ? fresh : pool, target, { seen, rng: Math.random })
  if (!chosen) throw new Error('Rodada sem problemas')
  return chosen
}

function RaceBoard({ puzzle, locked, onResult }: { puzzle: Puzzle; locked: boolean; onResult: (r: SolverResult) => void }) {
  const s = useSolver(puzzle, onResult, useSound())
  return (
    <Board
      id="relogio" fen={s.fen} orientation={s.state.playerColor} lastMove={s.lastMove} wrongSquare={s.wrongSquare}
      onMove={s.canPlay && !locked ? s.play : undefined}
    />
  )
}

const TICK = 200
const HURRY = 10_000

/** Isolado para que as batidas não redesenhem o tabuleiro. */
function Clock({ run, onExpire }: { run: Run; onExpire: () => void }) {
  const [now, setNow] = useState(run.startedAt)
  const left = remaining(run, now)
  useEffect(() => {
    if (run.end !== null) return
    const update = () => {
      const time = Date.now()
      setNow(time)
      if (remaining(run, time) === 0) onExpire()
    }
    const timer = setInterval(update, TICK)
    // Ao voltar para a aba, não espera a próxima batida.
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [run, onExpire])
  return (
    <p role="timer" aria-label="Tempo restante" className={`font-titulo text-5xl lining-nums tabular-nums md:text-7xl ${left <= HURRY ? 'text-erro' : ''}`}>
      {formatClock(left)}
    </p>
  )
}
