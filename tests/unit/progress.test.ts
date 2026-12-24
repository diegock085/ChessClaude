import { describe, expect, it } from 'vitest'
import { openingName } from '@/core/openings/names'
import { achievements } from '@/core/stats/achievements'
import { type Game, openingStats, ratingHistory } from '@/core/stats/games'
import { levelOf, LEVELS } from '@/core/stats/level'
import { puzzleHistory, weakThemes } from '@/core/stats/themes'

const game = (day: number, rating: number, extra: Partial<Game> = {}): Game =>
  ({ id: 'x', url: '', moves: '', at: new Date(2026, 0, day, 12).getTime(), timeClass: 'rapid', color: 'white', rating, result: 'win', opening: 'Italian-Game', ...extra })

describe('partidas', () => {
  it('evolução: último rating de cada dia, em ordem, só do ritmo pedido', () => {
    const games = [game(2, 1010), game(1, 1000), { ...game(2, 1020), at: new Date(2026, 0, 2, 13).getTime() }, game(3, 700, { timeClass: 'blitz' })]
    expect(ratingHistory(games, 'rapid')).toEqual([{ day: '2026-01-01', value: 1000 }, { day: '2026-01-02', value: 1020 }])
  })
  it('aberturas: junta variantes da família e conta empate como meio ponto', () => {
    const games = [
      game(1, 1, { opening: 'Italian-Game-Two-Knights-Defense-4.d3' }), game(1, 1, { result: 'draw' }),
      game(1, 1, { opening: 'Caro-Kann-Defense-Advance', result: 'loss' }), game(1, 1, { color: 'black' }), game(1, 1, { opening: null }),
    ]
    expect(openingStats(games, 'rapid', 'white')).toEqual([
      { name: 'Italiana', games: 2, score: 0.75 }, { name: 'Caro-Kann', games: 1, score: 0 },
    ])
  })
  it('traduz a família e mantém o nome original quando não conhece', () => {
    expect(openingName('Queens-Gambit-Declined-Slav-Defense')).toBe('Gambito da Dama Recusado')
    expect(openingName('Queens-Gambit-2...Nf6')).toBe('Gambito da Dama')
    expect(openingName('Weird-Name-Gambit-Accepted-4.Nf3')).toBe('Weird Name Gambit')
    expect(openingName('Something-3.d4')).toBe('Something')
  })
})

describe('nível', () => {
  it('segue o rating de problemas, com nomes de peças', () => {
    expect(levelOf(900)).toMatchObject({ name: 'Peão', next: { name: 'Cavalo', missing: 200 } })
    expect(levelOf(1100).name).toBe('Cavalo')
    expect(levelOf(2500)).toMatchObject({ name: 'Rei', next: null })
    expect(LEVELS).toHaveLength(6)
  })
})

describe('temas', () => {
  const at = (day: number, theme: string, correct: boolean, ratingAfter = 1200, mode = 'adaptativo') =>
    ({ themes: [theme, 'middlegame', 'crushing'], correct, at: new Date(2026, 0, day, 10).getTime(), mode, ratingAfter })
  it('mostra os piores primeiro, só temas do site com amostra suficiente', () => {
    const list = [...Array(5)].flatMap((_, i) => [at(1, 'fork', i < 1), at(1, 'pin', i < 4)]).concat(at(1, 'skewer', false))
    expect(weakThemes(list).map((t) => [t.id, t.rate])).toEqual([['fork', 0.2], ['pin', 0.8]])
  })
  it('histórico do rating de problemas ignora temas e revisão', () => {
    expect(puzzleHistory([at(1, 'pin', true, 1210), at(1, 'pin', true, 1220), at(2, 'pin', true, 1300, 'tema'), at(3, 'pin', false, 1190)]))
      .toEqual([{ day: '2026-01-01', value: 1220 }, { day: '2026-01-03', value: 1190 }])
  })
})

describe('conquistas', () => {
  const none = { completedDays: 0, longestStreak: 0, solved: 0, reviewed: 0, lessonsDone: 0, lessonsTotal: 21, endgamesDone: 0, endgamesTotal: 6 }
  it('são no máximo oito e começam bloqueadas, com andamento', () => {
    const list = achievements(none)
    expect(list.length).toBeLessThanOrEqual(8)
    expect(list.every((a) => !a.earned && a.value === 0 && a.goal > 0)).toBe(true)
  })
  it('liberam ao chegar à meta, sem passar dela', () => {
    const list = achievements({ ...none, completedDays: 1, longestStreak: 9, solved: 140, endgamesDone: 6 })
    expect(list.filter((a) => a.earned).map((a) => a.id)).toEqual(['primeiro-treino', 'semana', 'cem-problemas', 'finais'])
    expect(list.every((a) => a.value <= a.goal)).toBe(true)
  })
})
