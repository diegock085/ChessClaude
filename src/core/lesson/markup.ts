import { sanToPt } from '../notation/pt'

export interface TextPart {
  text: string
  /** Lances em SAN inglês, quando a parte é uma variante. */
  moves?: string[]
}

/** Separa "Jogue {Nf3 Nc6}." em texto e lances, já em notação brasileira. */
export function parseMarkup(source: string): TextPart[] {
  return source
    .split(/(\{[^}]+\})/)
    .filter(Boolean)
    .map((part) => {
      if (!part.startsWith('{')) return { text: part }
      const moves = part.slice(1, -1).split(' ').filter(Boolean)
      return { text: moves.map(sanToPt).join(' '), moves }
    })
}
