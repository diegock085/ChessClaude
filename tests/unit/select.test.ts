import { describe, expect, it } from 'vitest'
import { bandsAround, pickPuzzle, targetRating } from '@/core/puzzle/select'
import type { Puzzle } from '@/core/puzzle/types'

const mk = (id: string, rating: number, themes: string[] = ['middlegame']): Puzzle => ({
  id, rating, themes, rd: 80, fen: 'x', moves: [],
})
const pool = Array.from({ length: 1300 }, (_, i) => mk(`p${i}`, 600 + i, [i % 2 ? 'endgame' : 'middlegame']))
const seq = (n = 7) => () => { n = (n * 16807) % 2147483647; return n / 2147483647 }

describe('targetRating', () => {
  it('mira cerca de 75% de acerto quando o rating está firme', () => {
    expect(targetRating({ rating: 1391, rd: 70 })).toBeCloseTo(1200, -1)
  })
  it('escolhe problemas mais informativos durante a calibração', () => {
    expect(targetRating({ rating: 1391, rd: 300 })).toBeGreaterThan(1250)
  })
})

describe('pickPuzzle', () => {
  const ctx = { rating: { rating: 1200, rd: 70 }, seen: new Set<string>(), rng: seq() }

  it('fica perto do alvo', () => {
    const t = targetRating(ctx.rating)
    for (let i = 0; i < 50; i++) expect(Math.abs(pickPuzzle(pool, ctx)!.rating - t)).toBeLessThanOrEqual(60)
  })
  it('não repete problemas vistos', () => {
    const seen = new Set(pool.slice(0, 1299).map((p) => p.id))
    expect(pickPuzzle(pool, { ...ctx, seen })!.id).toBe('p1299')
  })
  it('volta a usar vistos só quando acabam os novos', () => {
    expect(pickPuzzle([mk('a', 1000)], { ...ctx, seen: new Set(['a']) })!.id).toBe('a')
  })
  it('filtra por tema', () => {
    for (let i = 0; i < 20; i++) expect(pickPuzzle(pool, { ...ctx, theme: 'endgame' })!.themes).toContain('endgame')
    expect(pickPuzzle(pool, { ...ctx, theme: 'inexistente' })).toBeNull()
  })
  it('favorece temas fracos', () => {
    const two = [...Array(50)].flatMap((_, i) => [mk(`f${i}`, 1010, ['fork']), mk(`g${i}`, 1010, ['pin'])])
    const rng = seq(3)
    let forks = 0
    for (let i = 0; i < 600; i++)
      if (pickPuzzle(two, { ...ctx, rng, weakness: new Map([['fork', 1]]) })!.themes[0] === 'fork') forks++
    expect(forks).toBeGreaterThan(340)
  })
  it('favorece meio-jogo e finais em relação à abertura', () => {
    const two = [...Array(50)].flatMap((_, i) => [mk(`o${i}`, 1010, ['opening']), mk(`e${i}`, 1010, ['endgame'])])
    const rng = seq(5)
    let end = 0
    for (let i = 0; i < 600; i++) if (pickPuzzle(two, { ...ctx, rng })!.themes[0] === 'endgame') end++
    expect(end).toBeGreaterThan(380)
  })
  it('devolve null sem problemas', () => {
    expect(pickPuzzle([], ctx)).toBeNull()
  })
})

describe('bandsAround', () => {
  const all = [600, 700, 800, 900, 1000, 1100, 1200]
  it('carrega a faixa do alvo e as vizinhas', () => {
    expect(bandsAround(1010, all)).toEqual([900, 1000, 1100])
  })
  it('respeita as pontas', () => {
    expect(bandsAround(300, all)).toEqual([600, 700])
    expect(bandsAround(2400, all)).toEqual([1100, 1200])
  })
})
