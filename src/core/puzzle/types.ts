export interface Puzzle {
  id: string
  /** Posição antes do lance do adversário. */
  fen: string
  /** Lances UCI. O primeiro é do adversário; a solução começa no segundo. */
  moves: string[]
  rating: number
  rd: number
  themes: string[]
}

export interface BoardMove {
  from: string
  to: string
  promotion?: string
}

export type PuzzleMode = 'adaptativo' | 'tema' | 'revisao'
/** Como a tentativa foi feita, incluindo as rodadas contra o relógio. */
export type AttemptMode = PuzzleMode | 'relogio'
