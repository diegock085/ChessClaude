import { describe, expect, it } from 'vitest'
import { pickAround } from '@/core/puzzle/select'
import type { Puzzle } from '@/core/puzzle/types'
import { answer, best, expire, formatClock, isRecord, remaining, startRun, targetAt } from '@/core/timed/run'

const T0 = 1_000_000
const at = (seconds: number) => T0 + seconds * 1000

describe('rodada contra o relógio', () => {
  it('conta acertos e o tempo que resta', () => {
    let run = startRun(3, T0)
    run = answer(answer(run, true, at(5)), true, at(9))
    expect(run).toMatchObject({ score: 2, mistakes: 0, end: null })
    expect(remaining(run, at(10))).toBe(170_000)
  })
  it('termina no terceiro erro e ignora o que vier depois', () => {
    let run = startRun(5, T0)
    for (const s of [1, 2]) run = answer(run, false, at(s))
    expect(run.end).toBeNull()
    run = answer(run, false, at(3))
    expect(run).toMatchObject({ mistakes: 3, end: 'erros' })
    expect(answer(run, true, at(4))).toEqual(run)
    expect(expire(run, at(900)).end).toBe('erros')
  })
  it('a aba em segundo plano não pausa o relógio', () => {
    const run = startRun(3, T0)
    expect(expire(run, at(179)).end).toBeNull()
    // Voltou meia hora depois, sem nenhuma batida no meio.
    expect(expire(run, at(1800)).end).toBe('tempo')
    expect(remaining(run, at(1800))).toBe(0)
  })
  it('resposta depois do fim do tempo não conta, nem como acerto nem como erro', () => {
    expect(answer(startRun(3, T0), true, at(180))).toMatchObject({ score: 0, mistakes: 0, end: 'tempo' })
    expect(answer(startRun(3, T0), false, at(200))).toMatchObject({ mistakes: 0, end: 'tempo' })
  })
  it('relógio do aparelho atrasado não dá tempo extra', () => {
    expect(remaining(startRun(3, T0), T0 - 60_000)).toBe(180_000)
  })
  it('mostra o tempo sem chegar a zero antes da hora', () => {
    expect([180_000, 61_000, 9_001, 1, 0].map(formatClock)).toEqual(['3:00', '1:01', '0:10', '0:01', '0:00'])
  })
})

describe('dificuldade crescente', () => {
  it('começa fácil, sobe a cada problema e respeita o banco', () => {
    const list = [0, 5, 10, 20].map((n) => targetAt(1200, n))
    expect(list[0]).toBeLessThan(1000)
    expect(list).toEqual([...list].sort((a, b) => a - b))
    expect(targetAt(700, 0)).toBe(600)
    expect(targetAt(1900, 200)).toBeLessThanOrEqual(1850)
  })
  it('escolhe perto do alvo pedido', () => {
    const pool = Array.from({ length: 100 }, (_, i): Puzzle => ({ id: `p${i}`, fen: '', moves: [], rating: 600 + i * 10, rd: 80, themes: [] }))
    const p = pickAround(pool, 900, { seen: new Set(), rng: () => 0.5 })
    expect(Math.abs(p!.rating - 900)).toBeLessThanOrEqual(60)
  })
})

describe('recordes', () => {
  const run = (minutes: 3 | 5, score: number) => ({ at: 1, minutes, score, mistakes: 0, end: 'tempo' as const })
  it('são separados por duração', () => {
    const runs = [run(3, 8), run(3, 11), run(5, 20)]
    expect(best(runs, 3)).toBe(11)
    expect(best(runs, 5)).toBe(20)
    expect(best([], 3)).toBeNull()
  })
  it('só vale superar, e zero não é recorde', () => {
    expect(isRecord([run(3, 8)], 3, 8)).toBe(false)
    expect(isRecord([run(3, 8)], 3, 9)).toBe(true)
    expect(isRecord([], 3, 0)).toBe(false)
    expect(isRecord([run(5, 30)], 3, 1)).toBe(true)
  })
})
