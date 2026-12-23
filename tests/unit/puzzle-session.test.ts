import { describe, expect, it } from 'vitest'
import { legalTargets, needsPromotion, playMove, solutionMove, startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'

const base = { rating: 1000, rd: 80, themes: [] }
// Exemplos publicados na documentação de database.lichess.org
const mateIn2: Puzzle = {
  ...base, id: '00sHx', fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'],
}
// Mate em um com duas soluções: Ta8# (registrada) e Tb8#
const twoMates: Puzzle = {
  ...base, id: 'dois', fen: '7k/5ppp/8/8/8/8/R7/1R4K1 b - - 0 1', moves: ['h8g8', 'a2a8'],
}
// 1...Rc7 2.b8=D+ : promoção
const promo: Puzzle = {
  ...base, id: 'promo', fen: '8/1P1k4/8/8/8/8/8/K7 b - - 0 1', moves: ['d7e7', 'b7b8q'],
}

describe('startPuzzle', () => {
  it('joga o primeiro lance pelo adversário e entrega a vez ao jogador', () => {
    const s = startPuzzle(mateIn2)
    expect(s.playerColor).toBe('white')
    expect(s.fen.split(' ')[1]).toBe('w')
    expect(s.lastMove).toEqual({ from: 'e8', to: 'd7' })
    expect(s.history).toEqual(['Kd7'])
    expect(s.status).toBe('playing')
  })

  it('rejeita sequências ilegais', () => {
    expect(() => startPuzzle({ ...mateIn2, moves: ['e8e1', 'a2e6'] })).toThrow()
  })
})

describe('playMove', () => {
  it('aceita o lance da solução e responde pelo adversário', () => {
    const r = playMove(startPuzzle(mateIn2), { from: 'a2', to: 'e6' })
    expect(r.result).toBe('correct')
    expect(r.state.history).toEqual(['Kd7', 'Be6+', 'Kd8'])
    expect(r.state.fen.split(' ')[1]).toBe('w')
    expect(r.afterPlayerFen).not.toBe(r.state.fen)
  })

  it('conclui o problema no último lance', () => {
    const first = playMove(startPuzzle(mateIn2), { from: 'a2', to: 'e6' })
    const last = playMove(first.state, { from: 'f7', to: 'f8' })
    expect(last.result).toBe('solved')
    expect(last.state.status).toBe('solved')
    expect(last.state.mistakes).toBe(0)
  })

  it('conta o erro, mantém a posição e permite tentar de novo', () => {
    const start = startPuzzle(mateIn2)
    const r = playMove(start, { from: 'f7', to: 'g7' })
    expect(r.result).toBe('wrong')
    expect(r.state.mistakes).toBe(1)
    expect(r.state.fen).toBe(start.fen)
    expect(playMove(r.state, { from: 'a2', to: 'e6' }).result).toBe('correct')
  })

  it('ignora lance ilegal sem contar erro', () => {
    const r = playMove(startPuzzle(mateIn2), { from: 'a2', to: 'a8' })
    expect(r.result).toBe('illegal')
    expect(r.state.mistakes).toBe(0)
  })

  it('aceita qualquer lance que dê mate', () => {
    expect(playMove(startPuzzle(twoMates), { from: 'b1', to: 'b8' }).result).toBe('solved')
    expect(playMove(startPuzzle(twoMates), { from: 'a2', to: 'a8' }).result).toBe('solved')
  })

  it('exige a peça certa na promoção', () => {
    const s = startPuzzle(promo)
    expect(playMove(s, { from: 'b7', to: 'b8', promotion: 'n' }).result).toBe('wrong')
    expect(playMove(s, { from: 'b7', to: 'b8', promotion: 'q' }).result).toBe('solved')
  })

  it('não altera um problema já resolvido', () => {
    const done = playMove(startPuzzle(twoMates), { from: 'a2', to: 'a8' }).state
    expect(playMove(done, { from: 'g1', to: 'g2' }).result).toBe('illegal')
  })
})

describe('ajudas do tabuleiro', () => {
  it('detecta quando é preciso escolher a promoção', () => {
    const s = startPuzzle(promo)
    expect(needsPromotion(s.fen, 'b7', 'b8')).toBe(true)
    expect(needsPromotion(s.fen, 'a1', 'a2')).toBe(false)
    expect(needsPromotion(s.fen, 'b7', 'c8')).toBe(false)
  })

  it('lista destinos legais sem repetir as promoções', () => {
    const s = startPuzzle(promo)
    expect(legalTargets(s.fen, 'b7')).toEqual(['b8'])
    expect(legalTargets(s.fen, 'h5')).toEqual([])
  })

  it('informa o próximo lance da solução', () => {
    expect(solutionMove(startPuzzle(mateIn2))).toEqual({ from: 'a2', to: 'e6', promotion: undefined })
    expect(solutionMove(playMove(startPuzzle(twoMates), { from: 'a2', to: 'a8' }).state)).toBeNull()
  })
})
