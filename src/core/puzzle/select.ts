import type { Puzzle } from './types'

interface AroundContext {
  seen: ReadonlySet<string>
  theme?: string
  /** Tema para fraqueza de 0 a 1. */
  weakness?: ReadonlyMap<string, number>
  rng: () => number
}

export interface PickContext extends AroundContext {
  rating: { rating: number; rd: number }
}

/** Diferença de rating que dá 75% de acerto esperado. */
const OFFSET_75 = 191
const OFFSET_CALIBRATION = 80
export const CALIBRATION_RD = 150
const WINDOWS = [60, 120, 250, 500, Infinity]
const MIN_CANDIDATES = 12
const OPENING_WEIGHT = 0.4

export function targetRating({ rating, rd }: { rating: number; rd: number }): number {
  return rating - (rd > CALIBRATION_RD ? OFFSET_CALIBRATION : OFFSET_75)
}

function weightOf(puzzle: Puzzle, weakness?: ReadonlyMap<string, number>): number {
  const base = puzzle.themes.includes('opening') ? OPENING_WEIGHT : 1
  const weakest = Math.max(0, ...puzzle.themes.map((t) => weakness?.get(t) ?? 0))
  return base * (1 + 1.5 * weakest)
}

export const pickPuzzle = (pool: readonly Puzzle[], ctx: PickContext): Puzzle | null =>
  pickAround(pool, targetRating(ctx.rating), ctx)

/** Sorteia um problema de rating próximo ao alvo, de preferência inédito. */
export function pickAround(pool: readonly Puzzle[], target: number, ctx: AroundContext): Puzzle | null {
  const { theme } = ctx
  const eligible = theme ? pool.filter((p) => p.themes.includes(theme)) : pool
  const fresh = eligible.filter((p) => !ctx.seen.has(p.id))
  const source = fresh.length > 0 ? fresh : eligible
  if (source.length === 0) return null

  let candidates: Puzzle[] = []
  for (const w of WINDOWS) {
    candidates = source.filter((p) => Math.abs(p.rating - target) <= w)
    if (candidates.length >= Math.min(MIN_CANDIDATES, source.length)) break
  }

  const weights = candidates.map((p) => weightOf(p, ctx.weakness))
  let ticket = ctx.rng() * weights.reduce((a, b) => a + b, 0)
  for (const [i, puzzle] of candidates.entries()) {
    ticket -= weights[i] ?? 0
    if (ticket < 0) return puzzle
  }
  return candidates.at(-1) ?? null
}

/** Faixas de 100 pontos a carregar: a do alvo e as vizinhas. */
export function bandsAround(target: number, bands: readonly number[]): number[] {
  const last = bands.length - 1
  let i = bands.findIndex((b) => target < b + 100)
  if (i === -1) i = last
  return bands.slice(Math.max(0, i - 1), Math.min(last, i + 1) + 1)
}
