import { themeName } from '../puzzle/theme-list'
import { localDay } from './day'
import { type DayValue, lastPerDay } from './games'

interface AttemptLike {
  themes: string[]
  correct: boolean
  at: number
}

export interface ThemeStat {
  attempts: number
  correct: number
}

const MIN_SAMPLE = 5
/** Acerto esperado nos problemas adaptativos; abaixo disso, o tema é fraco. */
const EXPECTED = 0.75

export function themeStats(attempts: readonly Pick<AttemptLike, 'themes' | 'correct'>[]): Map<string, ThemeStat> {
  const stats = new Map<string, ThemeStat>()
  for (const { themes, correct } of attempts) {
    for (const theme of themes) {
      const old = stats.get(theme) ?? { attempts: 0, correct: 0 }
      stats.set(theme, { attempts: old.attempts + 1, correct: old.correct + (correct ? 1 : 0) })
    }
  }
  return stats
}

export function weaknessMap(stats: ReadonlyMap<string, ThemeStat>): Map<string, number> {
  const weak = new Map<string, number>()
  for (const [theme, s] of stats) {
    if (s.attempts < MIN_SAMPLE) continue
    const gap = (EXPECTED - s.correct / s.attempts) / EXPECTED
    if (gap > 0) weak.set(theme, gap)
  }
  return weak
}

export function solvedOn(attempts: readonly AttemptLike[], day: string): number {
  return attempts.filter((a) => a.correct && localDay(new Date(a.at)) === day).length
}

export interface ThemeRate extends ThemeStat {
  id: string
  /** Fração de acertos, de 0 a 1. */
  rate: number
}

/** Temas do site com amostra suficiente, do pior para o melhor. */
export function weakThemes(attempts: readonly Pick<AttemptLike, 'themes' | 'correct'>[]): ThemeRate[] {
  return [...themeStats(attempts)]
    .filter(([id, s]) => s.attempts >= MIN_SAMPLE && themeName(id) !== undefined)
    .map(([id, s]) => ({ id, ...s, rate: s.correct / s.attempts }))
    .sort((a, b) => a.rate - b.rate || b.attempts - a.attempts)
}

export const puzzleHistory = (attempts: readonly { at: number; mode: string; ratingAfter: number }[]): DayValue[] =>
  lastPerDay(attempts.filter((a) => a.mode === 'adaptativo').map((a) => ({ at: a.at, value: Math.round(a.ratingAfter) })))
