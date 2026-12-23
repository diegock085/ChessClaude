'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { playMove, type PuzzleState, solutionMove, startPuzzle } from '@/core/puzzle/session'
import type { BoardMove, Puzzle } from '@/core/puzzle/types'
import { type SoundName, soundOfMove } from '@/core/sound/move-sound'

export interface SolverResult {
  correct: boolean
  hint: boolean
  seconds: number
}

const OPENING_DELAY = 450
const REPLY_DELAY = 420
const REVEAL_DELAY = 800

/** Conduz um problema: lance do adversário, tentativas, dica e solução. */
export function useSolver(
  puzzle: Puzzle,
  onResult: (result: SolverResult) => void,
  playSound: (name: SoundName) => void,
) {
  const [state, setState] = useState<PuzzleState>(() => startPuzzle(puzzle))
  /** Posição intermediária mostrada antes do próximo passo. */
  const [preview, setPreview] = useState<{ fen: string; lastMove?: BoardMove } | null>({ fen: puzzle.fen })
  const [wrongSquare, setWrongSquare] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const [hintUsed, setHintUsed] = useState(false)
  const [revealing, setRevealing] = useState(false)
  const reported = useRef(false)
  const startedAt = useRef(0)

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  const report = useCallback(
    (correct: boolean, usedHint: boolean) => {
      if (reported.current) return
      reported.current = true
      onResult({ correct, hint: usedHint, seconds: Math.round((Date.now() - startedAt.current) / 1000) })
    },
    [onResult],
  )

  useEffect(() => {
    if (!preview) return
    // Ao fim da espera, o lance do adversário aparece no tabuleiro: é a hora do som.
    const reply = state.history.at(-1)
    const timer = setTimeout(() => {
      setPreview(null)
      if (reply) playSound(soundOfMove(reply))
    }, preview.lastMove ? REPLY_DELAY : OPENING_DELAY)
    return () => clearTimeout(timer)
  }, [preview, state.history, playSound])

  const advance = useCallback((move: BoardMove) => {
    const outcome = playMove(state, move)
    if (outcome.result === 'illegal') return outcome.result
    const own = outcome.state.history[state.history.length]
    playSound(outcome.result === 'wrong' || !own ? 'wrong' : soundOfMove(own))
    setState(outcome.state)
    setHint(false)
    if (outcome.result === 'correct' && outcome.afterPlayerFen) {
      setPreview({ fen: outcome.afterPlayerFen, lastMove: move })
    }
    return outcome.result
  }, [state, playSound])

  useEffect(() => {
    if (!revealing || preview) return
    const move = solutionMove(state)
    if (!move) return
    const timer = setTimeout(() => advance(move), REVEAL_DELAY)
    return () => clearTimeout(timer)
  }, [revealing, preview, state, advance])

  const play = useCallback(
    (move: BoardMove) => {
      if (preview || revealing) return
      const result = advance(move)
      setWrongSquare(result === 'wrong' ? move.to : null)
      if (result === 'wrong') report(false, hintUsed)
      if (result === 'solved') {
        if (!reported.current) playSound('solved')
        report(true, hintUsed)
      }
    },
    [advance, hintUsed, playSound, preview, report, revealing],
  )

  const showHint = () => {
    setWrongSquare(null)
    setHint(true)
    setHintUsed(true)
  }

  const showSolution = () => {
    report(false, hintUsed)
    setWrongSquare(null)
    setHint(false)
    setRevealing(true)
  }

  const solved = state.status === 'solved'
  return {
    state,
    fen: preview?.fen ?? state.fen,
    lastMove: preview ? preview.lastMove : state.lastMove,
    canPlay: !preview && !revealing && !solved,
    hintSquare: hint ? (solutionMove(state)?.from ?? null) : null,
    wrongSquare,
    hintUsed,
    revealing,
    solved,
    play,
    showHint,
    showSolution,
  }
}
