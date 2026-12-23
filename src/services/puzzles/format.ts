import type { Puzzle } from '@/core/puzzle/types'

/** Linha compacta dos arquivos em public/puzzles. */
export type PuzzleRow = [id: string, fen: string, moves: string, rating: number, rd: number, themes: string]

export interface PuzzleManifest {
  source: string
  sourceUpdatedAt: string
  license: string
  total: number
  bands: { band: number; count: number }[]
  themes: Record<string, number>
}

export const toRow = (p: Puzzle): PuzzleRow => [p.id, p.fen, p.moves.join(' '), p.rating, p.rd, p.themes.join(' ')]

export const fromRow = ([id, fen, moves, rating, rd, themes]: PuzzleRow): Puzzle => ({
  id,
  fen,
  moves: moves.split(' '),
  rating,
  rd,
  themes: themes ? themes.split(' ') : [],
})
