import { describe, expect, it } from 'vitest'
import { solvedOn, themeStats, weaknessMap } from '@/core/stats/themes'
import { localDay } from '@/core/stats/day'

const at = (themes: string[], correct: boolean, mode = 'adaptativo' as const) =>
  ({ themes, correct, mode, at: new Date(2026, 0, 5, 23, 30).getTime() })

describe('desempenho por tema', () => {
  it('conta tentativas e acertos', () => {
    const s = themeStats([at(['fork', 'middlegame'], true), at(['fork'], false)])
    expect(s.get('fork')).toEqual({ attempts: 2, correct: 1 })
    expect(s.get('middlegame')).toEqual({ attempts: 1, correct: 1 })
  })
  it('só aponta fraqueza com amostra suficiente', () => {
    const few = weaknessMap(themeStats([at(['pin'], false), at(['pin'], false)]))
    expect(few.has('pin')).toBe(false)
    const many = weaknessMap(themeStats([...Array(10)].map((_, i) => at(['pin'], i < 3))))
    expect(many.get('pin')).toBeGreaterThan(0.5)
    const good = weaknessMap(themeStats([...Array(10)].map(() => at(['pin'], true))))
    expect(good.get('pin') ?? 0).toBe(0)
  })
  it('conta os problemas do dia', () => {
    expect(solvedOn([at([], true), at([], false)], '2026-01-05')).toBe(1)
  })
  it('usa a data local do aparelho', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDay(new Date(2026, 0, 6, 0, 1))).toBe('2026-01-06')
  })
})
