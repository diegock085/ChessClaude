import { createHash } from 'node:crypto'
import { StringDecoder } from 'node:string_decoder'
import { zstdDecompressSync } from 'node:zlib'
import { Chess } from 'chess.js'
import { parseUci } from '../../src/core/puzzle/session'
import type { Puzzle } from '../../src/core/puzzle/types'

const SKIPPABLE_MAGIC = 0x184d2a50
const HEADER_SIZE = 12
const SEED = 'chess-claude-1'

export const MIN_RATING = 600
export const MAX_RATING = 1900
export const BANDS = Array.from({ length: (MAX_RATING - MIN_RATING) / 100 }, (_, i) => MIN_RATING + i * 100)
export const bandOf = (rating: number) => Math.floor(rating / 100) * 100

export interface RawPuzzle extends Puzzle {
  popularity: number
  plays: number
}

/**
 * Lê o formato do pzstd: antes de cada frame há um frame "skippable" com o
 * tamanho do seguinte. O zlib do Node não lê essa sequência diretamente.
 */
export async function* decodeFrames(source: AsyncIterable<Uint8Array>): AsyncGenerator<string> {
  const text = new StringDecoder('utf8')
  let parts: Uint8Array[] = []
  let size = 0
  let needed = HEADER_SIZE
  let tail = ''
  for await (const chunk of source) {
    parts.push(chunk)
    size += chunk.length
    while (size >= needed) {
      const buffer = Buffer.concat(parts)
      if (buffer.readUInt32LE(0) !== SKIPPABLE_MAGIC || buffer.readUInt32LE(4) !== 4) {
        throw new Error('Formato inesperado: o arquivo não segue o padrão pzstd')
      }
      const end = HEADER_SIZE + buffer.readUInt32LE(8)
      parts = [buffer]
      if (size < end) {
        needed = end
        break
      }
      const lines = (tail + text.write(zstdDecompressSync(buffer.subarray(HEADER_SIZE, end)))).split('\n')
      tail = lines.pop() ?? ''
      yield* lines
      parts = [buffer.subarray(end)]
      size -= end
      needed = HEADER_SIZE
    }
  }
  if (size > 0) throw new Error('Arquivo incompleto: baixe de novo')
  tail += text.end()
  if (tail) yield tail
}

export function parseLine(line: string): RawPuzzle | null {
  const [id, fen, moves, rating, rd, popularity, plays, themes] = line.split(',')
  if (!id || !fen || !moves || !themes || !Number(rating)) return null
  return {
    id,
    fen,
    moves: moves.split(' '),
    rating: Number(rating),
    rd: Number(rd),
    popularity: Number(popularity),
    plays: Number(plays),
    themes: themes.split(' '),
  }
}

/** 0 é a melhor qualidade. Abaixo de 1000 há poucos problemas, então o filtro afrouxa. */
export function tierOf(p: RawPuzzle): number | null {
  if (p.rating < MIN_RATING || p.rating >= MAX_RATING) return null
  if (p.rd <= 85 && p.popularity >= 90 && p.plays >= 1000) return 0
  if (p.rating >= 1000) return null
  if (p.rd <= 95 && p.popularity >= 85 && p.plays >= 300) return 1
  if (p.rd <= 110 && p.popularity >= 80 && p.plays >= 100) return 2
  return null
}

export function isValidPuzzle(p: Puzzle): boolean {
  if (p.moves.length < 2 || p.moves.length % 2 !== 0) return false
  try {
    const chess = new Chess(p.fen)
    for (const uci of p.moves) chess.move(parseUci(uci))
    return !p.themes.includes('mate') || chess.isCheckmate()
  } catch {
    return false
  }
}

interface Ranked {
  key: number
  puzzle: RawPuzzle
}

/** Guarda só os N menores valores de chave, sem depender da ordem de leitura. */
class Lowest {
  private items: Ranked[] = []
  constructor(private readonly limit: number) {}
  add(item: Ranked) {
    this.items.push(item)
    if (this.items.length > this.limit * 2 + 100) this.trim()
  }
  private trim() {
    this.items = this.items
      .sort((a, b) => a.key - b.key || (a.puzzle.id < b.puzzle.id ? -1 : 1))
      .slice(0, this.limit)
  }
  list(): RawPuzzle[] {
    this.trim()
    return this.items.map((i) => i.puzzle)
  }
}

export interface Quotas {
  perBand: number
  perTheme: number
  themes: string[]
}

/** Sorteio reproduzível com cota por faixa, garantia por tema e reforço de meio-jogo e finais. */
export class Collector {
  private readonly pools = new Map<string, Lowest>()
  constructor(private readonly quotas: Quotas) {}

  private pool(band: number, name: string, limit: number): Lowest {
    const key = `${band}/${name}`
    let pool = this.pools.get(key)
    if (!pool) {
      pool = new Lowest(limit)
      this.pools.set(key, pool)
    }
    return pool
  }

  add(puzzle: RawPuzzle) {
    const tier = tierOf(puzzle)
    if (tier === null) return
    const hash = createHash('sha1').update(SEED + puzzle.id).digest().readUInt32LE(0) / 2 ** 32
    const item = { key: tier + hash, puzzle }
    const band = bandOf(puzzle.rating)
    const { perBand, perTheme, themes } = this.quotas
    this.pool(band, '*', perBand * 2).add(item)
    for (const theme of puzzle.themes) {
      if (theme === 'middlegame' || theme === 'endgame') this.pool(band, theme, perBand).add(item)
      else if (themes.includes(theme)) this.pool(band, theme, perTheme * 2).add(item)
    }
  }

  select(band: number): RawPuzzle[] {
    const { perBand, perTheme, themes } = this.quotas
    const chosen = new Map<string, RawPuzzle>()
    const take = (name: string, amount: number) => {
      let left = amount
      for (const p of this.pools.get(`${band}/${name}`)?.list() ?? []) {
        if (left <= 0 || chosen.size >= perBand) return
        if (chosen.has(p.id) || !isValidPuzzle(p)) continue
        chosen.set(p.id, p)
        left--
      }
    }
    for (const theme of themes) take(theme, perTheme)
    const half = Math.floor(((perBand - chosen.size) * 0.9) / 2)
    take('endgame', half)
    take('middlegame', half)
    take('*', perBand)
    return [...chosen.values()].sort((a, b) => a.rating - b.rating || (a.id < b.id ? -1 : 1))
  }
}
