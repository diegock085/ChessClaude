import { describe, expect, it } from 'vitest'
import { soundOfMove } from '@/core/sound/move-sound'

describe('soundOfMove', () => {
  it.each([
    ['Nf3', 'move'],
    ['e4', 'move'],
    ['Bxc4', 'capture'],
    ['exd6', 'capture'],
    ['O-O', 'castle'],
    ['O-O-O', 'castle'],
    ['b8=Q', 'promotion'],
    ['Be6+', 'check'],
    ['Rxe8+', 'check'],
    ['O-O+', 'check'],
    ['Qf8#', 'check'],
  ])('%s soa como %s', (san, sound) => {
    expect(soundOfMove(san)).toBe(sound)
  })
})
