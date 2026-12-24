import { Chess } from 'chess.js'
import { parseUci } from '../puzzle/session'
import type { Puzzle } from '../puzzle/types'
import type { Game } from '../stats/games'
import { themesOf } from './themes'

export interface MinedLine {
  move: string
  /** Para quem joga. */
  cp: number
  mate: number | null
  pv: string[]
}

export type Analyse = (fen: string, options: { nodes: number; lines: number }) => Promise<MinedLine[]>

/** Os primeiros lances são teoria ou gosto; o problema também precisa de um lance anterior. */
const FIRST_PLY = 4
const SCAN_NODES = 40_000
const DEEP_NODES = 400_000
/** Queda na chance de vitória, de 0 a 1, que caracteriza um erro grave. */
const BLUNDER = 0.2
/** Distância mínima entre o melhor lance e o segundo. */
const CLEAR = 0.15
/** Fora destes limites, a partida já estava decidida antes ou continuou decidida depois. */
const LOST_BEFORE = -250
const WON_AFTER = 250
const MAX_PER_GAME = 3
const MAX_PLAYER_MOVES = 3
const MATED = -10_000
/** O problema não entra na conta do rating; a incerteza fica no máximo. */
const UNRATED_RD = 350

/** Chance de vitória pela avaliação, com a curva publicada pelo Lichess. */
export const winChance = (cp: number): number => 1 / (1 + Math.exp(-0.00368208 * cp))

interface Ply {
  before: string
  after: string
  uci: string
  san: string
  color: 'w' | 'b'
}

function replay(moves: string): Ply[] {
  try {
    const chess = new Chess()
    return moves.split(' ').filter(Boolean).map((san) => {
      const m = chess.move(san)
      return { before: m.before, after: m.after, uci: m.lan, san: m.san, color: m.color }
    })
  } catch {
    // Registro ilegível: a partida fica de fora, e as outras seguem.
    return []
  }
}

class Cancelled extends Error {}

const isBlunder = (before: number, after: number) =>
  before >= LOST_BEFORE && after <= WON_AFTER && winChance(before) - winChance(after) >= BLUNDER

function isUnique([best, second]: MinedLine[]): boolean {
  // Sem segundo lance a jogada é forçada, e não há o que resolver.
  return best !== undefined && second !== undefined && winChance(best.cp) - winChance(second.cp) >= CLEAR
}

/** Procura na partida posições em que o jogador errou e só um lance era bom. Devolve null se cancelada. */
export async function mineGame(game: Game, analyse: Analyse, cancelled = () => false): Promise<Puzzle[] | null> {
  const ask: Analyse = (fen, options) => {
    if (cancelled()) throw new Cancelled()
    return analyse(fen, options)
  }
  /** Avaliação para quem joga, inclusive em posições encerradas. */
  async function evaluate(fen: string, nodes: number): Promise<number> {
    const chess = new Chess(fen)
    if (chess.isCheckmate()) return MATED
    if (chess.isDraw()) return 0
    return (await ask(fen, { nodes, lines: 1 }))[0]?.cp ?? 0
  }

  async function confirm(ply: Ply, previous: Ply, index: number): Promise<Puzzle | null> {
    const lines = await ask(ply.before, { nodes: DEEP_NODES, lines: 2 })
    const [best] = lines
    if (!best || best.move === ply.uci || !isUnique(lines)) return null
    if (!isBlunder(best.cp, -(await evaluate(ply.after, DEEP_NODES)))) return null
    return {
      id: `p-${game.id}-${index}`,
      fen: previous.before,
      moves: [previous.uci, ...(await solution(ply.before, best.move))],
      rating: game.rating,
      rd: UNRATED_RD,
      themes: themesOf(ply.before, best),
      game: { url: game.url, played: ply.san, at: game.at },
    }
  }

  /** Estende a linha enquanto o próximo lance do jogador também for único. */
  async function solution(fen: string, first: string): Promise<string[]> {
    const chess = new Chess(fen)
    const moves = [first]
    chess.move(parseUci(first))
    for (let own = 1; own < MAX_PLAYER_MOVES && !chess.isGameOver(); own++) {
      const [reply] = await ask(chess.fen(), { nodes: DEEP_NODES, lines: 1 })
      if (!reply) break
      chess.move(parseUci(reply.move))
      if (chess.isGameOver()) break
      const lines = await ask(chess.fen(), { nodes: DEEP_NODES, lines: 2 })
      if (!isUnique(lines) || !lines[0]) break
      moves.push(reply.move, lines[0].move)
      chess.move(parseUci(lines[0].move))
    }
    return moves
  }

  try {
    const plies = replay(game.moves)
    const own = game.color === 'white' ? 'w' : 'b'
    const candidates: { index: number; drop: number }[] = []
    let before = 0
    for (const [index, ply] of plies.entries()) {
      if (index < FIRST_PLY) continue
      if (index === FIRST_PLY) before = await evaluate(ply.before, SCAN_NODES)
      const after = -(await evaluate(ply.after, SCAN_NODES))
      if (ply.color === own && isBlunder(before, after)) candidates.push({ index, drop: winChance(before) - winChance(after) })
      before = -after
    }
    const worst = candidates.sort((a, b) => b.drop - a.drop).slice(0, MAX_PER_GAME)
    const found: Puzzle[] = []
    for (const { index } of worst) {
      const puzzle = await confirm(plies[index]!, plies[index - 1]!, index)
      if (puzzle) found.push(puzzle)
    }
    return found
  } catch (cause) {
    if (cause instanceof Cancelled) return null
    throw cause
  }
}
