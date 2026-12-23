import { describe, expect, it } from 'vitest'
import { sanToPt } from '@/core/notation/pt'
import { parseTypedMove } from '@/core/notation/typed'

describe('sanToPt', () => {
  it.each([
    ['Nf3', 'Cf3'],
    ['Bxc4', 'Bxc4'],
    ['Rxe8+', 'Txe8+'],
    ['Qh7#', 'Dh7#'],
    ['Kg1', 'Rg1'],
    ['Rad1', 'Tad1'],
    ['O-O-O', 'O-O-O'],
    ['e4', 'e4'],
    ['bxa8=Q+', 'bxa8=D+'],
    ['e8=N', 'e8=C'],
    ['e8=R#', 'e8=T#'],
  ])('converte %s em %s', (san, pt) => {
    expect(sanToPt(san)).toBe(pt)
  })
})

describe('parseTypedMove', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  it('entende notação em português e coordenadas', () => {
    expect(parseTypedMove(start, 'Cf3')).toEqual({ from: 'g1', to: 'f3', promotion: undefined })
    expect(parseTypedMove(start, ' e4 ')).toMatchObject({ from: 'e2', to: 'e4' })
    expect(parseTypedMove(start, 'e2e4')).toMatchObject({ from: 'e2', to: 'e4' })
  })
  it('dispensa x, + e #, e aceita roque com zeros', () => {
    expect(parseTypedMove('6k1/5ppp/8/8/8/8/8/R3K2R w KQ - 0 1', 'Ta8')).toMatchObject({ from: 'a1', to: 'a8' })
    expect(parseTypedMove('6k1/5ppp/8/8/8/8/8/R3K2R w KQ - 0 1', '0-0')).toMatchObject({ from: 'e1', to: 'g1' })
  })
  it('exige a peça da promoção', () => {
    const fen = '8/1P2k3/8/8/8/8/8/K7 w - - 0 1'
    expect(parseTypedMove(fen, 'b8=D')).toEqual({ from: 'b7', to: 'b8', promotion: 'q' })
    expect(parseTypedMove(fen, 'b8')).toBeNull()
  })
  it('recusa lance ilegal ou ambíguo', () => {
    expect(parseTypedMove(start, 'Dh5')).toBeNull()
    expect(parseTypedMove(start, '')).toBeNull()
    expect(parseTypedMove('6k1/8/8/8/8/8/4K3/R6R w - - 0 1', 'Td1')).toBeNull()
  })
})
