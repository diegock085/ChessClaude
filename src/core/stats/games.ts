import { openingName } from '../openings/names'
import { localDay } from './day'

export type TimeClass = 'rapid' | 'blitz'
export type Color = 'white' | 'black'

export interface Game {
  id: string
  url: string
  /** Lances em SAN, separados por espaço. */
  moves: string
  at: number
  timeClass: TimeClass
  color: Color
  /** Rating do jogador depois da partida. */
  rating: number
  result: 'win' | 'draw' | 'loss'
  /** Trecho final do endereço da abertura no chess.com. */
  opening: string | null
}

export interface DayValue {
  day: string
  value: number
}

/** Um ponto por dia local, com o último valor do dia. */
export function lastPerDay(points: readonly { at: number; value: number }[]): DayValue[] {
  const days = new Map<string, number>()
  for (const p of [...points].sort((a, b) => a.at - b.at)) days.set(localDay(new Date(p.at)), p.value)
  return [...days].map(([day, value]) => ({ day, value }))
}

export const ratingHistory = (games: readonly Game[], timeClass: TimeClass): DayValue[] =>
  lastPerDay(games.filter((g) => g.timeClass === timeClass).map((g) => ({ at: g.at, value: g.rating })))

export interface OpeningStat {
  name: string
  games: number
  /** Pontos por partida, com empate valendo meio. */
  score: number
}

const POINTS = { win: 1, draw: 0.5, loss: 0 } as const

export function openingStats(games: readonly Game[], timeClass: TimeClass, color: Color, limit = 6): OpeningStat[] {
  const totals = new Map<string, { games: number; points: number }>()
  for (const g of games) {
    if (g.timeClass !== timeClass || g.color !== color || !g.opening) continue
    const name = openingName(g.opening)
    const old = totals.get(name) ?? { games: 0, points: 0 }
    totals.set(name, { games: old.games + 1, points: old.points + POINTS[g.result] })
  }
  return [...totals]
    .map(([name, t]) => ({ name, games: t.games, score: t.points / t.games }))
    .sort((a, b) => b.games - a.games)
    .slice(0, limit)
}
