import { nextOwnPuzzle } from '@/core/mining/queue'
import { pickPuzzle, targetRating } from '@/core/puzzle/select'
import type { Puzzle, PuzzleMode } from '@/core/puzzle/types'
import { dueCards } from '@/core/srs/review'
import { themeStats, weaknessMap } from '@/core/stats/themes'
import { type AppData, puzzleLoader } from '@/state/app-context'

interface Request {
  mode: PuzzleMode
  theme?: string
  /** Problema já mostrado na tela anterior. */
  id?: string
}

/** Escolhe o próximo problema conforme o modo. Devolve null quando não há mais. */
export async function nextPuzzle(app: AppData, { mode, theme, id }: Request): Promise<Puzzle | null> {
  if (mode === 'revisao') return dueCards(app.cards, new Date())[0]?.puzzle ?? null
  if (mode === 'partida') return nextOwnPuzzle(app.ownPuzzles, app.attempts, id)
  const filter = mode === 'tema' ? theme : undefined
  const pool = await puzzleLoader.pool(targetRating(app.rating), filter)
  const requested = id ? pool.find((p) => p.id === id) : undefined
  if (requested) return requested
  return pickPuzzle(pool, {
    rating: app.rating,
    seen: new Set(app.attempts.map((a) => a.puzzleId)),
    theme: filter,
    weakness: weaknessMap(themeStats(app.attempts.filter((a) => a.mode === 'adaptativo'))),
    rng: Math.random,
  })
}
