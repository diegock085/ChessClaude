import { Chess } from 'chess.js'
import type { BoardMove } from '../puzzle/types'
import { sanToPt } from './pt'

const simplify = (text: string) => text.replace(/0/g, 'O').replace(/[x+#=\s]/g, '')

/** Interpreta um lance digitado: "Cf3", "exd5", "b8=D", "O-O" ou "g1f3". */
export function parseTypedMove(fen: string, text: string): BoardMove | null {
  const typed = simplify(text)
  if (!typed) return null
  const matches = new Chess(fen)
    .moves({ verbose: true })
    .filter((m) => simplify(sanToPt(m.san)) === typed || m.lan === text.trim().toLowerCase())
  const [move] = matches
  return move && matches.length === 1 ? { from: move.from, to: move.to, promotion: move.promotion } : null
}
