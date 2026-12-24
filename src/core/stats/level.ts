export interface Level {
  name: string
  piece: 'wP' | 'wN' | 'wB' | 'wR' | 'wQ' | 'wK'
  from: number
}

/** Faixas do rating de problemas. O banco vai de 600 a 1900. */
export const LEVELS: readonly Level[] = [
  { name: 'Peão', piece: 'wP', from: 0 },
  { name: 'Cavalo', piece: 'wN', from: 1100 },
  { name: 'Bispo', piece: 'wB', from: 1300 },
  { name: 'Torre', piece: 'wR', from: 1500 },
  { name: 'Dama', piece: 'wQ', from: 1700 },
  { name: 'Rei', piece: 'wK', from: 1850 },
]

export function levelOf(rating: number): Level & { next: { name: string; missing: number } | null } {
  const rounded = Math.round(rating)
  const index = LEVELS.findLastIndex((l) => rounded >= l.from)
  const level = LEVELS[Math.max(0, index)]!
  const next = LEVELS[Math.max(0, index) + 1]
  return { ...level, next: next ? { name: next.name, missing: next.from - rounded } : null }
}
