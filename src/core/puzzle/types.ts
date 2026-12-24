export interface Puzzle {
  id: string
  /** Posição antes do lance do adversário. */
  fen: string
  /** Lances UCI. O primeiro é do adversário; a solução começa no segundo. */
  moves: string[]
  rating: number
  rd: number
  themes: string[]
  /** Presente nos problemas tirados das partidas do jogador. */
  game?: {
    url: string
    /** O lance errado, em SAN. */
    played: string
    at: number
  }
}

export interface BoardMove {
  from: string
  to: string
  promotion?: string
}

export type PuzzleMode = 'adaptativo' | 'tema' | 'revisao' | 'partida'
/** Como a tentativa foi feita, incluindo as rodadas contra o relógio. */
export type AttemptMode = PuzzleMode | 'relogio'
