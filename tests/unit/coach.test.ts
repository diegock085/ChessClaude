import { describe, expect, it, vi } from 'vitest'
import { fromUci, viewGame } from '@/core/lesson/game'
import { createCoach, pressingMove } from '@/services/engine/coach'
import type { EngineLine } from '@/services/engine/client'

const kpk = '8/8/8/4k3/4P3/4K3/8/8 w - - 0 1'
const line = (move: string, cp: number): EngineLine => ({ move, cp, mate: null, pv: [move] })
const engineOf = (...lines: EngineLine[]) => ({ analyse: vi.fn(async () => lines), close: () => {} })
const noTable = { probe: async () => null }

describe('treinador', () => {
  it('prefere a tablebase ao motor', async () => {
    const engine = engineOf(line('e3d3', 90))
    const coach = createCoach({ engine: () => engine, tablebase: { probe: async () => ({ verdict: 'draw' as const, best: 'e3d3', holding: ['e3d3'] }) }, rng: () => 0 })
    expect(await coach.verdict(kpk, 'white')).toBe('draw')
    expect(engine.analyse).not.toHaveBeenCalled()
  })
  it('sem tablebase, usa a avaliação do motor pelo lado do aluno', async () => {
    const coach = createCoach({ engine: () => engineOf(line('e3d3', 400)), tablebase: noTable, rng: () => 0 })
    expect(await coach.verdict(kpk, 'white')).toBe('win')
    expect(await coach.verdict(kpk, 'black')).toBe('loss')
  })
  it('conhece o resultado de posições encerradas', async () => {
    const coach = createCoach({ engine: () => engineOf(), tablebase: noTable, rng: () => 0 })
    expect(await coach.verdict('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', 'white')).toBe('win')
    expect(await coach.verdict('4k3/4P3/4K3/8/8/8/8/8 b - - 0 1', 'white')).toBe('draw')
  })
  it('no nível máximo, resiste com o lance da tablebase; nos outros, joga pelo motor', async () => {
    const tablebase = { probe: async () => ({ verdict: 'loss' as const, best: 'e3f3', holding: ['e3f3', 'e3d3'] }) }
    const coach = createCoach({ engine: () => engineOf(line('e3d3', 10)), tablebase, rng: () => 0 })
    expect(await coach.reply(kpk, 'maximo')).toBe('e3f3')
    expect(await coach.reply(kpk, 'nivel')).toBe('e3d3')
  })
  it('falha se o motor não oferece lance', async () => {
    const coach = createCoach({ engine: () => engineOf(), tablebase: noTable, rng: () => 0 })
    await expect(coach.reply(kpk, 'nivel')).rejects.toThrow()
  })
})

describe('pressingMove', () => {
  it('avança quando pode, em vez de passear com o rei', () => {
    expect(pressingMove(kpk, ['e3e2', 'e3d3', 'e3f2'], () => 0)).toBe('e3d3')
    expect(pressingMove('8/8/4k3/8/3KP3/8/8/8 w - - 0 1', ['e4e5', 'd4c3'], () => 0)).toBe('e4e5')
  })
  it('sobe o rei antes de correr com o peão, sem abandoná-lo', () => {
    expect(pressingMove('8/8/3k4/8/4P3/3K4/8/8 w - - 0 1', ['e4e5', 'd3d4', 'd3c4'], () => 0)).toBe('d3d4')
    expect(pressingMove('8/8/4k3/8/3KP3/8/8/8 w - - 0 1', ['d4c5', 'd4c3', 'e4e5'], () => 0)).toBe('e4e5')
  })
  it('às vezes varia', () => {
    expect(pressingMove(kpk, ['e3d3', 'e3f3', 'e3e2'], () => 0.99)).toBe('e3e2')
  })
})

describe('partida de treino', () => {
  it('refaz a posição e percebe a terceira repetição', () => {
    const start = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1'
    const lap = ['a1a2', 'e8e7', 'a2a1', 'e7e8'].map(fromUci)
    expect(viewGame(start, lap)).toMatchObject({ turn: 'white', repeated: false, lastMove: { from: 'e7', to: 'e8' }, history: ['Ra2', 'Ke7', 'Ra1', 'Ke8'] })
    expect(viewGame(start, [...lap, ...lap]).repeated).toBe(true)
  })
  it('lê a promoção', () => {
    expect(fromUci('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
  })
})
