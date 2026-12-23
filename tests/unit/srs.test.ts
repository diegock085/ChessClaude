import { describe, expect, it } from 'vitest'
import { dueCards, gradeFor, newReviewCard, reviewCard } from '@/core/srs/review'
import type { Puzzle } from '@/core/puzzle/types'

const puzzle: Puzzle = { id: 'a', fen: 'f', moves: ['e2e4', 'e7e5'], rating: 1000, rd: 80, themes: [] }
const now = new Date(2026, 0, 10, 20, 0)
const day = 86_400_000

describe('gradeFor', () => {
  it('traduz o resultado em nota', () => {
    expect(gradeFor({ correct: false, hint: false, seconds: 5 })).toBe('again')
    expect(gradeFor({ correct: true, hint: true, seconds: 5 })).toBe('hard')
    expect(gradeFor({ correct: true, hint: false, seconds: 120 })).toBe('hard')
    expect(gradeFor({ correct: true, hint: false, seconds: 20 })).toBe('good')
  })
})

describe('agenda de revisão', () => {
  it('traz o erro de volta no dia seguinte, não no mesmo dia', async () => {
    const c = await newReviewCard(puzzle, 'lichess', now)
    expect(dueCards([c], now)).toEqual([])
    expect(dueCards([c], new Date(2026, 0, 11, 7, 0))).toEqual([c])
  })
  it('afasta as revisões a cada acerto', async () => {
    let c = await newReviewCard(puzzle, 'lichess', now)
    const gaps: number[] = []
    for (let i = 0; i < 4; i++) {
      const at = new Date(c.dueAt)
      c = await reviewCard(c, 'good', at)
      gaps.push((c.dueAt - at.getTime()) / day)
    }
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]!).toBeGreaterThan(gaps[i - 1]!)
  })
  it('encurta o intervalo depois de um novo erro', async () => {
    let c = await newReviewCard(puzzle, 'lichess', now)
    for (let i = 0; i < 3; i++) c = await reviewCard(c, 'good', new Date(c.dueAt))
    const at = new Date(c.dueAt)
    const failed = await reviewCard(c, 'again', at)
    const ok = await reviewCard(c, 'good', at)
    expect(failed.dueAt).toBeLessThan(ok.dueAt)
    expect(dueCards([failed], at)).toEqual([])
  })
  it('guarda dados simples, que sobrevivem ao backup em JSON', async () => {
    const c = await newReviewCard(puzzle, 'lichess', now)
    const copy = JSON.parse(JSON.stringify(c))
    expect(copy).toEqual(c)
    expect((await reviewCard(copy, 'good', new Date(c.dueAt))).dueAt).toBeGreaterThan(c.dueAt)
  })
  it('ordena pela data mais antiga', async () => {
    const a = { ...(await newReviewCard(puzzle, 'lichess', now)), id: 'a', dueAt: 200 }
    const b = { ...a, id: 'b', dueAt: 100 }
    expect(dueCards([a, b], now).map((c) => c.id)).toEqual(['b', 'a'])
  })
})
