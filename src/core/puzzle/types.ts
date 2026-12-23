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
