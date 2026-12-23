'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fromUci, viewGame } from '@/core/lesson/game'
import { finalPosition } from '@/core/lesson/position'
import { judge, type Outcome, outcome } from '@/core/lesson/practice'
import type { EngineStep, Verdict } from '@/core/lesson/types'
import type { BoardMove } from '@/core/puzzle/types'
import { type SoundName, soundOfMove } from '@/core/sound/move-sound'
import { openBrowserEngine } from '@/services/engine/browser'
import type { Engine } from '@/services/engine/client'
import { createCoach } from '@/services/engine/coach'
import { createTablebase } from '@/services/tablebase/client'

const REPLY_PAUSE = 450
const pause = () => new Promise((resolve) => setTimeout(resolve, REPLY_PAUSE))
const tablebase = createTablebase((url, init) => fetch(url, init))

interface Game {
  moves: BoardMove[]
  /** Resultado teórico para o aluno antes do lance dele. */
  verdict: Verdict | null
  slip: boolean
  result: Outcome | null
}

const NEW_GAME: Game = { moves: [], verdict: null, slip: false, result: null }

/** Partida de treino contra o motor, com aviso quando a vitória ou o empate escapa. */
export function usePractice(step: EngineStep, playSound: (name: SoundName) => void) {
  const start = useMemo(() => finalPosition(step), [step])
  const [game, setGame] = useState<Game>(NEW_GAME)
  const [failed, setFailed] = useState(false)
  /** Muda ao recomeçar, voltar ou tentar de novo, e descarta respostas atrasadas. */
  const [attempt, setAttempt] = useState(0)
  const engine = useRef<Engine | null>(null)
  const coach = useMemo(
    () => createCoach({ engine: () => (engine.current ??= openBrowserEngine()), tablebase, rng: Math.random }),
    [],
  )
  useEffect(() => () => {
    engine.current?.close()
    engine.current = null
  }, [])

  const view = useMemo(() => viewGame(start, game.moves), [start, game.moves])
  const ownTurn = view.turn === step.side
  const ownMoves = useCallback(
    (count: number) => Math.floor((count + (viewGame(start, []).turn === step.side ? 1 : 0)) / 2),
    [start, step.side],
  )

  useEffect(() => {
    if (game.result || game.slip || (ownTurn && game.verdict)) return
    let active = true

    /** Depois do lance do aluno: avalia, encerra, avisa ou responde. */
    async function advance() {
      const verdict = await coach.verdict(view.fen, step.side)
      if (!active) return
      const last = game.moves.at(-1)
      const finished = outcome({
        goal: step.goal, side: step.side, fen: view.fen, moves: ownMoves(game.moves.length), movesGoal: step.movesGoal,
        verdict, promoted: !ownTurn && Boolean(last?.promotion), repeated: view.repeated,
      })
      const slip = !ownTurn && game.verdict !== null && judge(step.goal, game.verdict, verdict) === 'slip'
      if (slip) {
        playSound('wrong')
        // Um lance que joga fora o resultado pode ser refeito, mesmo que tenha encerrado a partida.
        return setGame((g) => ({ ...g, slip: true }))
      }
      if (finished) {
        playSound(finished.success ? 'solved' : 'wrong')
        return setGame((g) => ({ ...g, result: finished }))
      }
      if (ownTurn) return setGame((g) => ({ ...g, verdict }))
      const [uci] = await Promise.all([coach.reply(view.fen, step.level), pause()])
      if (!active) return
      const moves = [...game.moves, fromUci(uci)]
      playSound(soundOfMove(viewGame(start, moves).history.at(-1) ?? ''))
      setGame((g) => ({ ...g, moves, verdict: null }))
    }

    advance().catch((cause: unknown) => {
      if (!active) return
      console.error('Falha no treino contra o motor', cause)
      // Um Worker que falhou não se recupera; o próximo pedido abre outro.
      engine.current?.close()
      engine.current = null
      setFailed(true)
    })
    return () => {
      active = false
    }
  }, [attempt, coach, game, ownMoves, ownTurn, playSound, start, step, view])

  const reset = (next: Game) => {
    setFailed(false)
    setGame(next)
    setAttempt((n) => n + 1)
  }

  return {
    view,
    ...game,
    failed,
    moveCount: ownMoves(game.moves.length),
    canPlay: ownTurn && game.verdict !== null && !game.result && !game.slip && !failed,
    play(move: BoardMove) {
      const moves = [...game.moves, move]
      playSound(soundOfMove(viewGame(start, moves).history.at(-1) ?? ''))
      setGame((g) => ({ ...g, moves }))
    },
    /** Desfaz o lance que deixou o resultado escapar. */
    undo: () => reset({ ...game, moves: game.moves.slice(0, -1), slip: false }),
    /** Segue apesar do aviso: o resultado de antes não vale mais. */
    accept: () => reset({ ...game, slip: false, verdict: null }),
    restart: () => reset(NEW_GAME),
    retry: () => reset(game),
  }
}
