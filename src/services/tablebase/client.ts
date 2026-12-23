import { flipVerdict } from '@/core/lesson/practice'
import type { Verdict } from '@/core/lesson/types'

export interface TablebaseResult {
  /** Resultado com jogo perfeito, para quem joga. */
  verdict: Verdict
  /** Melhor lance: o que vence mais rápido ou resiste mais. */
  best: string | null
  /** Todos os lances que mantêm esse resultado. */
  holding: string[]
}

const URL_ = 'https://tablebase.lichess.ovh/standard'
const MAX_PIECES = 7
const TIMEOUT = 6_000
const VERDICTS: Record<string, Verdict> = {
  win: 'win',
  loss: 'loss',
  draw: 'draw',
  // Vitórias que a regra dos 50 lances anula.
  'cursed-win': 'draw',
  'blessed-loss': 'draw',
}

const countPieces = (fen: string) => (fen.split(' ')[0]?.match(/[a-z]/gi) ?? []).length

/** Resultado exato de finais com até 7 peças. Devolve null quando não há resposta. */
export function createTablebase(fetch: (url: string, init?: RequestInit) => Promise<Response>) {
  const cache = new Map<string, TablebaseResult>()

  async function probe(fen: string): Promise<TablebaseResult | null> {
    if (countPieces(fen) > MAX_PIECES) return null
    const saved = cache.get(fen)
    if (saved) return saved
    try {
      const res = await fetch(`${URL_}?fen=${fen.replace(/ /g, '_')}`, { signal: AbortSignal.timeout(TIMEOUT) })
      if (!res.ok) return null
      const data = (await res.json()) as { category?: string; moves?: { uci: string; category: string }[] }
      const verdict = VERDICTS[data.category ?? '']
      if (!verdict) return null
      const moves = data.moves ?? []
      // A categoria de cada lance é a do adversário, que joga em seguida.
      const holding = moves.filter((m) => VERDICTS[m.category] === flipVerdict(verdict)).map((m) => m.uci)
      const result = { verdict, best: moves[0]?.uci ?? null, holding }
      cache.set(fen, result)
      return result
    } catch {
      return null
    }
  }

  return { probe }
}
