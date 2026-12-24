import type { Puzzle } from '../puzzle/types'

/** Próximo erro das próprias partidas ainda não tentado, dos mais recentes para os antigos. */
export function nextOwnPuzzle(puzzles: readonly Puzzle[], attempts: readonly { puzzleId: string }[], id?: string): Puzzle | null {
  const requested = id ? puzzles.find((p) => p.id === id) : undefined
  return requested ?? untried(puzzles, attempts)[0] ?? null
}

export function untried(puzzles: readonly Puzzle[], attempts: readonly { puzzleId: string }[]): Puzzle[] {
  const tried = new Set(attempts.map((a) => a.puzzleId))
  return puzzles.filter((p) => !tried.has(p.id)).sort((a, b) => (b.game?.at ?? 0) - (a.game?.at ?? 0))
}
