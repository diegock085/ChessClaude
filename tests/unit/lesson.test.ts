import { describe, expect, it } from 'vitest'
import { parseMarkup } from '@/core/lesson/markup'
import { playLessonMove, startPlay } from '@/core/lesson/player'
import { finalPosition } from '@/core/lesson/position'
import { judge, outcome } from '@/core/lesson/practice'
import { lessonOfTheDay, recommend, weakTheme } from '@/core/lesson/recommend'
import type { Lesson, PlayStep } from '@/core/lesson/types'

const step: PlayStep = {
  kind: 'play', title: 't', text: [], side: 'white', setup: 'e4 e5',
  moves: [
    { san: 'Nf3', goal: 'Ataque e5.', note: 'Isso.', accept: { Nc3: 'Também serve.' }, mistakes: { Qh5: 'Cedo demais.' } },
    { san: 'Nc6' },
    { san: 'Bc4', goal: 'Mire f7.' },
  ],
}

describe('passo de lances', () => {
  it('monta a posição e apresenta o objetivo', () => {
    const s = startPlay(step)
    expect(s.fen).toBe(finalPosition({ setup: 'e4 e5' }))
    expect(s).toMatchObject({ status: 'playing', goal: 'Ataque e5.', mistakes: 0 })
  })
  it('avança com o lance certo e responde pelo adversário', () => {
    const r = playLessonMove(startPlay(step), { from: 'g1', to: 'f3' })
    expect(r).toMatchObject({ result: 'correct', note: 'Isso.' })
    expect(r.state.goal).toBe('Mire f7.')
    expect(r.state.history).toEqual(['Nf3', 'Nc6'])
    const last = playLessonMove(r.state, { from: 'f1', to: 'c4' })
    expect(last.result).toBe('done')
    expect(last.state.status).toBe('done')
  })
  it('explica alternativa boa sem contar erro', () => {
    const r = playLessonMove(startPlay(step), { from: 'b1', to: 'c3' })
    expect(r).toMatchObject({ result: 'accepted', note: 'Também serve.' })
    expect(r.state.mistakes).toBe(0)
  })
  it('explica erro conhecido e conta', () => {
    const r = playLessonMove(startPlay(step), { from: 'd1', to: 'h5' })
    expect(r).toMatchObject({ result: 'mistake', note: 'Cedo demais.' })
    expect(r.state.mistakes).toBe(1)
  })
  it('lance desconhecido repete o objetivo; ilegal é ignorado', () => {
    expect(playLessonMove(startPlay(step), { from: 'a2', to: 'a3' })).toMatchObject({ result: 'other', note: null })
    expect(playLessonMove(startPlay(step), { from: 'a1', to: 'a5' }).result).toBe('illegal')
  })
  it('joga sozinho quando o adversário começa', () => {
    const black: PlayStep = { ...step, side: 'black', setup: 'e4', moves: [{ san: 'e5' }] }
    expect(startPlay(black).fen.split(' ')[1]).toBe('b')
    const opp: PlayStep = { ...step, side: 'black', setup: '', moves: [{ san: 'e4' }, { san: 'e5', goal: 'g' }] }
    expect(startPlay(opp)).toMatchObject({ history: ['e4'], goal: 'g' })
  })
})

describe('marcação de lances no texto', () => {
  it('separa texto e lances, em português', () => {
    expect(parseMarkup('Jogue {Nf3 Nc6} e siga.')).toEqual([
      { text: 'Jogue ' }, { text: 'Cf3 Cc6', moves: ['Nf3', 'Nc6'] }, { text: ' e siga.' },
    ])
  })
})

describe('juiz do treino', () => {
  it('acusa quando a vitória ou o empate escapa', () => {
    expect(judge('win', 'win', 'draw')).toBe('slip')
    expect(judge('win', 'win', 'win')).toBe('ok')
    expect(judge('draw', 'draw', 'loss')).toBe('slip')
    expect(judge('win', 'draw', 'draw')).toBe('ok')
  })
  const base = { goal: 'win' as const, side: 'white' as const, moves: 3, movesGoal: 10, verdict: 'win' as const, promoted: false }
  const start = finalPosition({})
  it('encerra com mate, afogamento e promoção segura', () => {
    expect(outcome({ ...base, fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1' })).toMatchObject({ success: true })
    expect(outcome({ ...base, fen: '4k3/4P3/4K3/8/8/8/8/8 b - - 0 1' })).toMatchObject({ success: false })
    expect(outcome({ ...base, goal: 'draw', side: 'black', fen: '4k3/4P3/4K3/8/8/8/8/8 b - - 0 1' })).toMatchObject({ success: true })
    expect(outcome({ ...base, fen: start, promoted: true })).toMatchObject({ success: true })
    expect(outcome({ ...base, fen: start, promoted: true, verdict: 'draw' })).toBeNull()
  })
  it('aceita a defesa que resiste o bastante e segue enquanto falta', () => {
    const d = { ...base, goal: 'draw' as const, verdict: 'draw' as const, fen: start }
    expect(outcome({ ...d, moves: 10 })).toMatchObject({ success: true })
    expect(outcome({ ...d, moves: 9 })).toBeNull()
  })
  it('a partida de abertura termina no número de lances', () => {
    expect(outcome({ ...base, goal: 'play', fen: start, moves: 10, verdict: 'draw' })).toMatchObject({ success: true })
    expect(outcome({ ...base, goal: 'play', fen: start, moves: 10, verdict: 'loss' })).toMatchObject({ success: false })
  })
  it('manter a vantagem exige terminar com ela', () => {
    const k = { ...base, goal: 'keep' as const, fen: start }
    expect(judge('keep', 'win', 'draw')).toBe('slip')
    expect(outcome({ ...k, moves: 9 })).toBeNull()
    expect(outcome({ ...k, moves: 10 })).toMatchObject({ success: true })
    expect(outcome({ ...k, moves: 10, verdict: 'draw' })).toMatchObject({ success: false })
  })
  it('repetição encerra: ruim para quem quer vencer, boa para quem defende', () => {
    expect(outcome({ ...base, fen: start, repeated: true })).toMatchObject({ success: false })
    expect(outcome({ ...base, goal: 'draw', verdict: 'draw', fen: start, repeated: true })).toMatchObject({ success: true })
  })
  it('levar mate é derrota', () => {
    expect(outcome({ ...base, side: 'black', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1' })).toMatchObject({ success: false })
  })
})

describe('recommend', () => {
  const mk = (id: string, area: Lesson['area'], min: number, max: number): Lesson =>
    ({ id, area, title: id, summary: '', minutes: 10, range: [min, max], steps: [] })
  const all = [mk('ab', 'aberturas', 800, 1400), mk('mj', 'meio-jogo', 800, 1200), mk('fi', 'finais', 900, 1300), mk('av', 'finais', 1600, 2000)]
  const none = new Map<string, { completed: boolean }>()
  it('começa por meio-jogo e finais dentro da faixa', () => {
    expect(recommend(all, none, 1045)?.id).toBe('mj')
    expect(recommend(all, new Map([['mj', { completed: true }]]), 1045)?.id).toBe('fi')
  })
  it('tema fraco sobe a aula que o treina, sem sair da faixa', () => {
    const lessons = [{ ...all[0]!, themes: ['fork'] }, all[1]!, { ...all[3]!, themes: ['pin'] }]
    expect(recommend(lessons, none, 1045, new Map([['fork', 0.6]]))?.id).toBe('ab')
    expect(recommend(lessons, none, 1045, new Map([['pin', 1]]))?.id).toBe('mj')
    expect(weakTheme({ themes: ['fork', 'pin'] }, new Map([['fork', 0.2], ['pin', 0.5]]))).toBe('pin')
    expect(weakTheme({ themes: ['fork'] }, new Map())).toBeNull()
  })
  it('com tudo feito, o treino do dia revê a aula mais antiga', () => {
    const done = new Map(all.map((l, i) => [l.id, { completed: true, updatedAt: 10 - i }]))
    expect(lessonOfTheDay(all, done, 1045, new Map())?.id).toBe('av')
    expect(lessonOfTheDay(all, new Map(), 1045, new Map())?.id).toBe('mj')
  })
  it('retoma a aula começada', () => {
    expect(recommend(all, new Map([['ab', { completed: false }]]), 1045)?.id).toBe('ab')
  })
  it('fora de todas as faixas, sugere a mais próxima; tudo feito, null', () => {
    expect(recommend(all, none, 2300)?.id).toBe('av')
    expect(recommend(all, new Map(all.map((l) => [l.id, { completed: true }])), 1045)).toBeNull()
  })
})
