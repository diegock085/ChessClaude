import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import { parseUci } from '../puzzle/session'

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const OPENING_MOVES = 10
/** Dos dois lados somados, sem contar reis e peões. */
const ENDGAME_PIECES = 6
const LONGEST_MATE = 3
/** Até esta vantagem, o lance único serve para se segurar, não para ganhar. */
const HOLDING = 100
const ENDGAMES: Partial<Record<PieceSymbol, string>> = {
  r: 'rookEndgame', q: 'queenEndgame', b: 'bishopEndgame', n: 'knightEndgame',
}

const allPieces = (chess: Chess) => chess.board().flat().filter((p) => p !== null)
const officers = (chess: Chess) => allPieces(chess).filter((p) => p.type !== 'k' && p.type !== 'p')

export type Phase = 'opening' | 'middlegame' | 'endgame'

function phaseOf(chess: Chess): Phase {
  if (officers(chess).length <= ENDGAME_PIECES) return 'endgame'
  return chess.moveNumber() <= OPENING_MOVES ? 'opening' : 'middlegame'
}
export const gamePhase = (fen: string): Phase => phaseOf(new Chess(fen))

function endgameKind(chess: Chess): string | null {
  const types = new Set(officers(chess).map((p) => p.type))
  if (types.size === 0) return 'pawnEndgame'
  const [only] = types
  return types.size === 1 && only ? (ENDGAMES[only] ?? null) : null
}

/** A peça que chegou ataca dois alvos que valem a pena: rei, peça maior ou peça sem defesa. */
function isFork(after: Chess, square: Square, mover: PieceSymbol, side: Color): boolean {
  const enemy = side === 'w' ? 'b' : 'w'
  const targets = allPieces(after).filter((p) =>
    p.color === enemy && p.type !== 'p' && after.attackers(p.square, side).includes(square)
    && (VALUE[p.type] > VALUE[mover] || !after.isAttacked(p.square, enemy)))
  return targets.length >= 2
}

/** Temas simples, só os que dá para afirmar olhando a posição e o melhor lance. */
export function themesOf(fen: string, best: { move: string; cp: number; mate: number | null }): string[] {
  const chess = new Chess(fen)
  const side = chess.turn()
  const enemy = side === 'w' ? 'b' : 'w'
  const phase = phaseOf(chess)
  const themes: string[] = [phase]
  const kind = phase === 'endgame' ? endgameKind(chess) : null
  if (kind) themes.push(kind)

  const target = parseUci(best.move).to as Square
  const prey = chess.get(target)
  const hanging = prey && prey.type !== 'p' && !chess.isAttacked(target, enemy)
  const move = chess.move(parseUci(best.move))
  if (best.mate !== null && best.mate > 0 && best.mate <= LONGEST_MATE) themes.push(`mateIn${best.mate}`)
  if (hanging) themes.push('hangingPiece')
  if (move.promotion) themes.push('promotion')
  if (move.piece !== 'k' && isFork(chess, target, move.promotion ?? move.piece, side)) themes.push('fork')
  if (best.cp <= HOLDING) themes.push('defensiveMove')
  return themes
}
