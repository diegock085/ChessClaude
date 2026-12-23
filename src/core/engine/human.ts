export type Level = 'aprendiz' | 'nivel' | 'forte' | 'maximo'

export interface Candidate {
  move: string
  /** Avaliação em centésimos de peão, para quem joga. */
  cp: number
}

interface LevelSettings {
  nodes: number
  lines: number
  /** Quanto maior, mais variado e menos preciso. */
  temperature: number
  /** Perda máxima aceita num lance, para o adversário não entregar a partida. */
  maxLoss: number
}

/** O UCI_Elo do Stockfish começa em 1320; estes níveis cobrem a faixa abaixo dele. */
export const LEVELS: Record<Level, LevelSettings> = {
  aprendiz: { nodes: 4_000, lines: 6, temperature: 110, maxLoss: 300 },
  nivel: { nodes: 12_000, lines: 6, temperature: 55, maxLoss: 200 },
  forte: { nodes: 80_000, lines: 4, temperature: 18, maxLoss: 60 },
  maximo: { nodes: 300_000, lines: 1, temperature: 0, maxLoss: 0 },
}

/** Sorteia entre lances razoáveis, favorecendo os melhores. */
export function pickHumanMove(candidates: readonly Candidate[], level: Level, rng: () => number): string | null {
  const best = [...candidates].sort((a, b) => b.cp - a.cp)[0]
  if (!best) return null
  const { temperature, maxLoss } = LEVELS[level]
  if (temperature === 0) return best.move
  const options = candidates
    .map((c) => ({ move: c.move, loss: best.cp - c.cp }))
    .filter((c) => c.loss <= maxLoss)
    .map((c) => ({ move: c.move, weight: Math.exp(-c.loss / temperature) }))
  let ticket = rng() * options.reduce((sum, o) => sum + o.weight, 0)
  for (const option of options) {
    ticket -= option.weight
    if (ticket < 0) return option.move
  }
  return best.move
}
