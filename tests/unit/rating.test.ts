import { describe, expect, it } from 'vitest'
import { expectedScore, updateGlicko2, updatePuzzleRating } from '@/core/rating/glicko2'
import { startingPuzzleRating } from '@/core/rating/start'

describe('Glicko-2', () => {
  it('reproduz o exemplo do artigo de Glickman', () => {
    const r = updateGlicko2({ rating: 1500, rd: 200, volatility: 0.06 }, [
      { rating: 1400, rd: 30, score: 1 },
      { rating: 1550, rd: 100, score: 0 },
      { rating: 1700, rd: 300, score: 0 },
    ])
    expect(r.rating).toBeCloseTo(1464.06, 1)
    expect(r.rd).toBeCloseTo(151.52, 1)
    expect(r.volatility).toBeCloseTo(0.05999, 4)
  })

  const me = { rating: 1200, rd: 100, volatility: 0.06 }
  const puzzle = { rating: 1200, rd: 80 }

  it('sobe com acerto e desce com erro', () => {
    expect(updatePuzzleRating(me, puzzle, true).rating).toBeGreaterThan(1200)
    expect(updatePuzzleRating(me, puzzle, false).rating).toBeLessThan(1200)
  })

  it('premia mais o acerto em problema difícil', () => {
    const hard = updatePuzzleRating(me, { rating: 1500, rd: 80 }, true).rating
    const easy = updatePuzzleRating(me, { rating: 900, rd: 80 }, true).rating
    expect(hard).toBeGreaterThan(easy)
  })

  it('move mais quando a incerteza é alta e nunca trava', () => {
    const fresh = updatePuzzleRating({ ...me, rd: 300 }, puzzle, true).rating - 1200
    const settled = updatePuzzleRating({ ...me, rd: 60 }, puzzle, true).rating - 1200
    expect(fresh).toBeGreaterThan(settled * 3)
    let r = me
    for (let i = 0; i < 400; i++) r = updatePuzzleRating(r, { rating: r.rating, rd: 80 }, i % 2 === 0)
    expect(r.rd).toBeGreaterThanOrEqual(60)
  })

  it('fica dentro de limites', () => {
    let r = { rating: 450, rd: 350, volatility: 0.06 }
    for (let i = 0; i < 20; i++) r = updatePuzzleRating(r, { rating: 600, rd: 80 }, false)
    expect(r.rating).toBeGreaterThanOrEqual(400)
  })

  it('estima 50% entre iguais', () => {
    expect(expectedScore(1200, 1200)).toBeCloseTo(0.5)
    expect(expectedScore(1391, 1200)).toBeCloseTo(0.75, 2)
  })
})

describe('startingPuzzleRating', () => {
  it('usa faixas, não uma conversão direta', () => {
    expect(startingPuzzleRating(1045)).toBe(1200)
    expect(startingPuzzleRating(1000)).toBe(startingPuzzleRating(1099))
  })
  it('cresce com o rapid e tem limites', () => {
    const xs = [100, 700, 900, 1045, 1300, 1500, 1700, 2500].map(startingPuzzleRating)
    expect([...xs].sort((a, b) => a - b)).toEqual(xs)
    expect(xs[0]).toBeGreaterThanOrEqual(700)
    expect(xs.at(-1)).toBeLessThanOrEqual(1800)
  })
  it('usa um valor médio sem rating', () => {
    expect(startingPuzzleRating(null)).toBe(1200)
  })
})
