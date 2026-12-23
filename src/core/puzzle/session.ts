import { Chess, type Square } from 'chess.js'
import type { BoardMove, Puzzle } from './types'

export interface PuzzleState {
  puzzle: Puzzle
  fen: string
  /** Índice do próximo lance em puzzle.moves. */
  ply: number
  playerColor: 'white' | 'black'
  status: 'playing' | 'solved'
  mistakes: number
  lastMove: { from: string; to: string }
  /** Lances jogados, em SAN. */
  history: string[]
}

export type MoveResult = 'correct' | 'solved' | 'wrong' | 'illegal'

export interface MoveOutcome {
  state: PuzzleState
  result: MoveResult
  /** Posição logo após o lance do jogador, antes da resposta, para animar. */
  afterPlayerFen?: string
}

export function parseUci(uci: string): BoardMove {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
}

function tryMove(chess: Chess, move: BoardMove) {
  try {
    return chess.move(move)
  } catch {
    return null
  }
}

function requireMove(chess: Chess, uci: string | undefined, id: string) {
  const played = uci ? tryMove(chess, parseUci(uci)) : null
  if (!played) throw new Error(`Problema ${id}: lance inválido (${uci ?? 'ausente'})`)
  return played
}

/** Joga o lance do adversário e devolve a posição que o jogador deve resolver. */
export function startPuzzle(puzzle: Puzzle): PuzzleState {
  const chess = new Chess(puzzle.fen)
  const first = requireMove(chess, puzzle.moves[0], puzzle.id)
  return {
    puzzle,
    fen: chess.fen(),
    ply: 1,
    playerColor: chess.turn() === 'w' ? 'white' : 'black',
    status: 'playing',
    mistakes: 0,
    lastMove: { from: first.from, to: first.to },
    history: [first.san],
  }
}

export function playMove(state: PuzzleState, move: BoardMove): MoveOutcome {
  if (state.status !== 'playing') return { state, result: 'illegal' }
  const chess = new Chess(state.fen)
  const played = tryMove(chess, move)
  if (!played) return { state, result: 'illegal' }

  const expected = parseUci(state.puzzle.moves[state.ply] ?? '')
  const matches =
    played.from === expected.from && played.to === expected.to && played.promotion === expected.promotion
  const mates = chess.isCheckmate()
  if (!matches && !mates) {
    return { state: { ...state, mistakes: state.mistakes + 1 }, result: 'wrong' }
  }

  const afterPlayerFen = chess.fen()
  const history = [...state.history, played.san]
  const lastMove = { from: played.from, to: played.to }
  if (mates || state.ply + 1 >= state.puzzle.moves.length) {
    const solved: PuzzleState = { ...state, fen: afterPlayerFen, ply: state.ply + 1, status: 'solved', lastMove, history }
    return { state: solved, result: 'solved', afterPlayerFen }
  }

  const reply = requireMove(chess, state.puzzle.moves[state.ply + 1], state.puzzle.id)
  return {
    state: {
      ...state,
      fen: chess.fen(),
      ply: state.ply + 2,
      lastMove: { from: reply.from, to: reply.to },
      history: [...history, reply.san],
    },
    result: 'correct',
    afterPlayerFen,
  }
}

export function solutionMove(state: PuzzleState): BoardMove | null {
  const uci = state.status === 'playing' ? state.puzzle.moves[state.ply] : undefined
  return uci ? parseUci(uci) : null
}

function movesFrom(fen: string, from: string) {
  return new Chess(fen).moves({ square: from as Square, verbose: true })
}

export function legalTargets(fen: string, from: string): string[] {
  return [...new Set(movesFrom(fen, from).map((m) => m.to as string))]
}

export function needsPromotion(fen: string, from: string, to: string): boolean {
  return movesFrom(fen, from).some((m) => m.to === to && m.promotion !== undefined)
}
