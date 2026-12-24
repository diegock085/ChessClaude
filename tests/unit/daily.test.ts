import { describe, expect, it } from 'vitest'
import {
  activeSession, addTime, closeBlock, currentBlock, finishItem, newSession, targets,
} from '@/core/daily/session'
import { addDays, streak } from '@/core/daily/streak'

const now = new Date(2026, 0, 10, 20, 0)
const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000)

describe('treino do dia', () => {
  it('começa pela revisão, com 3, 7 e 5 minutos', () => {
    const s = newSession(now)
    expect(s).toMatchObject({ day: '2026-01-10', completedAt: null })
    expect(currentBlock(s)).toBe('revisao')
    expect(targets(s)).toEqual({ revisao: 180, problemas: 420, aula: 300 })
  })
  it('fila vazia passa os 3 minutos para os problemas', () => {
    const s = closeBlock(newSession(now), 'revisao', now)
    expect(currentBlock(s)).toBe('problemas')
    expect(targets(s).problemas).toBe(600)
  })
  it('fila que acaba antes passa só o tempo que sobrou', () => {
    const s = closeBlock(addTime(newSession(now), 'revisao', 60, now), 'revisao', now)
    expect(targets(s).problemas).toBe(540)
  })
  it('o tempo não interrompe o problema em curso', () => {
    let s = addTime(newSession(now), 'revisao', 200, now)
    expect(currentBlock(s)).toBe('revisao')
    s = finishItem(s, 'revisao', now)
    expect(currentBlock(s)).toBe('problemas')
    expect(targets(s).problemas).toBe(420)
    s = finishItem(addTime(s, 'problemas', 419, now), 'problemas', now)
    expect(currentBlock(s)).toBe('problemas')
  })
  it('a aula fecha com 5 minutos ativos ou ao ser concluída', () => {
    const ready = closeBlock(closeBlock(newSession(now), 'revisao', now), 'problemas', now)
    expect(addTime(ready, 'aula', 299, now).completedAt).toBeNull()
    expect(addTime(ready, 'aula', 300, now).completedAt).toBe(now.getTime())
    expect(closeBlock(ready, 'aula', later(2)).completedAt).toBe(later(2).getTime())
  })
  it('só completa com os três blocos, e a hora da conclusão não muda depois', () => {
    let s = closeBlock(newSession(now), 'aula', now)
    expect(s.completedAt).toBeNull()
    s = closeBlock(closeBlock(s, 'revisao', now), 'problemas', now)
    expect(currentBlock(s)).toBeNull()
    expect(addTime(s, 'aula', 30, later(5)).completedAt).toBe(now.getTime())
  })
  it('retoma a sessão interrompida do mesmo dia', () => {
    const s = addTime(newSession(now), 'revisao', 60, now)
    expect(activeSession([s], later(120))).toEqual(s)
  })
  it('treino que passa da meia-noite termina valendo para o dia em que começou', () => {
    const late = new Date(2026, 0, 10, 23, 50)
    const s = addTime(newSession(late), 'revisao', 60, late)
    expect(activeSession([s], new Date(2026, 0, 11, 0, 5)).day).toBe('2026-01-10')
    expect(activeSession([s], new Date(2026, 0, 11, 9, 0))).toMatchObject({ day: '2026-01-11', seconds: { revisao: 0 } })
  })
  it('depois da meia-noite, um treino já completo não impede o novo', () => {
    const late = new Date(2026, 0, 10, 23, 58)
    const done = (['revisao', 'problemas', 'aula'] as const).reduce((s, b) => closeBlock(s, b, late), newSession(late))
    expect(activeSession([done], new Date(2026, 0, 11, 0, 5)).day).toBe('2026-01-11')
  })
})

describe('sequência', () => {
  it('conta dias seguidos e espera até o fim do dia de hoje', () => {
    expect(streak(['2026-01-08', '2026-01-09'], '2026-01-10')).toEqual({ current: 2, longest: 2, today: false })
    expect(streak(['2026-01-10', '2026-01-08', '2026-01-09'], '2026-01-10')).toEqual({ current: 3, longest: 3, today: true })
  })
  it('zera depois de um dia sem treino, mas guarda a maior', () => {
    expect(streak(['2026-01-05', '2026-01-06', '2026-01-08'], '2026-01-10')).toEqual({ current: 0, longest: 2, today: false })
    expect(streak([], '2026-01-10')).toEqual({ current: 0, longest: 0, today: false })
  })
  it('atravessa meses, anos bissextos e horário de verão', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    expect(streak(['2025-12-31', '2026-01-01'], '2026-01-01').current).toBe(2)
    // Virada do horário de verão nos EUA: o dia tem 23 horas.
    expect(streak(['2026-03-07', '2026-03-08', '2026-03-09'], '2026-03-09').current).toBe(3)
  })
  it('viagem para oeste: o aparelho volta um dia e a sequência continua', () => {
    expect(streak(['2026-01-09', '2026-01-10'], '2026-01-09').current).toBe(2)
  })
})
