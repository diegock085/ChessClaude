import { Chess } from 'chess.js'
import type { BoardMove } from '../puzzle/types'
import type { Side } from './types'

export interface GameView {
  fen: string
  turn: Side
  lastMove?: { from: string; to: string }
  repeated: boolean
  history: string[]
}

/** Partida de treino: posição inicial mais lances, para poder voltar e contar repetições. */
export function viewGame(start: string, moves: readonly BoardMove[]): GameView {
  const chess = new Chess(start)
  for (const move of moves) chess.move(move)
  const last = moves.at(-1)
  return {
    fen: chess.fen(),
    turn: chess.turn() === 'w' ? 'white' : 'black',
    lastMove: last && { from: last.from, to: last.to },
    repeated: chess.isThreefoldRepetition(),
    history: chess.history(),
  }
}

export const fromUci = (uci: string): BoardMove => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
