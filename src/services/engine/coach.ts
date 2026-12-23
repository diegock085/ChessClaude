import { Chess } from 'chess.js'
import { type Level, LEVELS, pickHumanMove } from '@/core/engine/human'
import { flipVerdict, verdictFromCp } from '@/core/lesson/practice'
import type { Side, Verdict } from '@/core/lesson/types'
import type { TablebaseResult } from '../tablebase/client'
import type { Engine } from './client'

interface CoachDeps {
  /** Chamado só quando o motor é necessário, para não baixá-lo à toa. */
  engine: () => Pick<Engine, 'analyse'>
  tablebase: { probe: (fen: string) => Promise<TablebaseResult | null> }
  rng: () => number
}

const VERDICT_NODES = 120_000
const VARIETY = 0.25

const turnOf = (fen: string): Side => (fen.split(' ')[1] === 'w' ? 'white' : 'black')

/** Quanto um lance aperta a defesa: rei que sobe junto do peão, depois peão apoiado. */
function pressure(fen: string, uci: string): number {
  const chess = new Chess(fen)
  const { piece, color, from, to } = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  const king = chess.findPiece({ type: 'k', color })[0]
  const pawn = chess.findPiece({ type: 'p', color })[0]
  if (!king || !pawn) return 0
  const files = Math.abs(king.charCodeAt(0) - pawn.charCodeAt(0))
  const ranks = Math.abs(Number(king[1]) - Number(pawn[1]))
  if (Math.max(files, ranks) > 1) return 0
  if (piece === 'p') return 2
  return (Number(to[1]) - Number(from[1])) * (color === 'w' ? 1 : -1) > 0 ? 3 : 1
}

/** Em finais empatados, escolhe um lance que obriga a defesa a responder certo. */
export function pressingMove(fen: string, holding: readonly string[], rng: () => number): string | null {
  const ordered = [...holding].sort((a, b) => pressure(fen, b) - pressure(fen, a))
  // O último quarto do sorteio traz um lance qualquer, para o treino não ser sempre igual.
  const roll = rng()
  if (roll > 1 - VARIETY) return ordered[Math.floor(((roll - (1 - VARIETY)) / VARIETY) * ordered.length)] ?? null
  return ordered[0] ?? null
}

/** Adversário e juiz dos treinos: tablebase nos finais, Stockfish no resto. */
export function createCoach({ engine, tablebase, rng }: CoachDeps) {
  /** Resultado teórico para o lado pedido. */
  async function verdict(fen: string, side: Side): Promise<Verdict> {
    const mine = (v: Verdict) => (turnOf(fen) === side ? v : flipVerdict(v))
    const chess = new Chess(fen)
    if (chess.isCheckmate()) return mine('loss')
    if (chess.isDraw()) return 'draw'
    const exact = await tablebase.probe(fen)
    if (exact) return mine(exact.verdict)
    const [best] = await engine().analyse(fen, { nodes: VERDICT_NODES, lines: 1 })
    if (!best) throw new Error('O motor não avaliou a posição')
    return mine(verdictFromCp(best.cp))
  }

  async function reply(fen: string, level: Level): Promise<string> {
    if (level === 'maximo') {
      const exact = await tablebase.probe(fen)
      const move = exact?.verdict === 'draw' ? pressingMove(fen, exact.holding, rng) : exact?.best
      if (move) return move
    }
    const { nodes, lines } = LEVELS[level]
    const move = pickHumanMove(await engine().analyse(fen, { nodes, lines }), level, rng)
    if (!move) throw new Error('O motor não encontrou um lance')
    return move
  }

  return { verdict, reply }
}

export type Coach = ReturnType<typeof createCoach>
