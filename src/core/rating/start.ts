/**
 * Ponto de partida do rating de problemas por faixa do rapid.
 * Não é uma conversão entre as escalas do chess.com e do Lichess: é um palpite
 * que os primeiros problemas corrigem.
 */
const STARTS: ReadonlyArray<readonly [belowRapid: number, start: number]> = [
  [600, 800],
  [800, 950],
  [1000, 1100],
  [1200, 1200],
  [1400, 1400],
  [1600, 1600],
]
const HIGHEST_START = 1750
const DEFAULT_START = 1200

export function startingPuzzleRating(rapid: number | null): number {
  if (rapid === null) return DEFAULT_START
  return STARTS.find(([limit]) => rapid < limit)?.[1] ?? HIGHEST_START
}
