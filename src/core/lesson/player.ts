import { Chess } from 'chess.js'
import type { BoardMove } from '../puzzle/types'
import { setupBoard } from './position'
import type { PlayMove, PlayStep } from './types'

export interface PlayState {
  step: PlayStep
  fen: string
  /** Índice do próximo lance em step.moves. */
  index: number
  goal: string | null
  status: 'playing' | 'done'
  mistakes: number
  history: string[]
  lastMove?: { from: string; to: string }
}

export type PlayResult = 'correct' | 'done' | 'accepted' | 'mistake' | 'other' | 'illegal'

export interface PlayOutcome {
  state: PlayState
  result: PlayResult
  note: string | null
  /** Posição após o lance do aluno, antes da resposta, para animar. */
  afterPlayerFen?: string
}

const turnOf = (fen: string) => (fen.split(' ')[1] === 'w' ? 'white' : 'black')

/** Joga pelo adversário até ser a vez do aluno ou a linha acabar. */
function settle(state: PlayState): PlayState {
  const next = state.step.moves[state.index]
  if (!next) return { ...state, status: 'done', goal: null }
  if (turnOf(state.fen) === state.step.side) return { ...state, goal: next.goal ?? null }
  return settle(apply(state, next.san))
}

function apply(state: PlayState, san: string): PlayState {
  const chess = new Chess(state.fen)
  const move = chess.move(san, { strict: true })
  return {
    ...state,
    fen: chess.fen(),
    index: state.index + 1,
    history: [...state.history, move.san],
    lastMove: { from: move.from, to: move.to },
  }
}

export function startPlay(step: PlayStep): PlayState {
  return settle({
    step, fen: setupBoard(step).fen(), index: 0, goal: null, status: 'playing', mistakes: 0, history: [],
  })
}

function trySan(fen: string, move: BoardMove): string | null {
  try {
    return new Chess(fen).move(move).san
  } catch {
    return null
  }
}

export function playLessonMove(state: PlayState, move: BoardMove): PlayOutcome {
  const expected: PlayMove | undefined = state.status === 'playing' ? state.step.moves[state.index] : undefined
  const san = expected && trySan(state.fen, move)
  if (!expected || !san) return { state, result: 'illegal', note: null }

  if (san === expected.san) {
    const played = apply(state, san)
    const next = settle(played)
    return {
      state: next,
      result: next.status === 'done' ? 'done' : 'correct',
      note: expected.note ?? null,
      afterPlayerFen: played.fen,
    }
  }
  const good = expected.accept?.[san]
  if (good) return { state, result: 'accepted', note: good }
  const bad = expected.mistakes?.[san]
  if (bad) return { state: { ...state, mistakes: state.mistakes + 1 }, result: 'mistake', note: bad }
  return { state, result: 'other', note: null }
}

/** Lance da aula, para a ajuda. */
export function expectedMove(state: PlayState): { from: string; to: string } | null {
  const san = state.status === 'playing' ? state.step.moves[state.index]?.san : undefined
  if (!san) return null
  const { from, to } = new Chess(state.fen).move(san, { strict: true })
  return { from, to }
}
