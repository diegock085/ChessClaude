import { zstdCompressSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { Collector, decodeFrames, isValidPuzzle, parseLine, tierOf } from '../../scripts/lib/pipeline'

const line =
  '00sHx,q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17,e8d7 a2e6 d7d8 f7f8,1760,80,93,1500,mate mateIn2 middlegame short,https://lichess.org/yyznGmXs/black#34,Italian_Game,'

/** Mesmo formato do pzstd: frame "skippable" com o tamanho do frame seguinte. */
function pzstd(parts: string[]): Buffer {
  return Buffer.concat(
    parts.flatMap((p) => {
      const body = zstdCompressSync(Buffer.from(p))
      const head = Buffer.alloc(12)
      head.writeUInt32LE(0x184d2a50, 0)
      head.writeUInt32LE(4, 4)
      head.writeUInt32LE(body.length, 8)
      return [head, body]
    }),
  )
}

async function* chunks(buf: Buffer, size: number) {
  for (let i = 0; i < buf.length; i += size) yield buf.subarray(i, i + size)
}

async function linesOf(buf: Buffer, size: number) {
  const out: string[] = []
  for await (const l of decodeFrames(chunks(buf, size))) out.push(l)
  return out
}

describe('decodeFrames', () => {
  it('lê vários frames, com linhas e acentos cortados entre eles', async () => {
    const buf = pzstd(['um,dois\ntrê', 's,quatro\ncin', 'co\n'])
    for (const size of [1, 7, 1000]) expect(await linesOf(buf, size)).toEqual(['um,dois', 'três,quatro', 'cinco'])
  })
  it('acusa arquivo cortado', async () => {
    const buf = pzstd(['um\n', 'dois\n'])
    await expect(linesOf(buf.subarray(0, buf.length - 3), 10)).rejects.toThrow(/incompleto/)
  })
  it('acusa formato inesperado', async () => {
    await expect(linesOf(Buffer.from('isto nao e zstd!!'), 10)).rejects.toThrow(/formato/i)
  })
})

describe('parseLine', () => {
  it('lê os campos usados', () => {
    const p = parseLine(line)!
    expect(p).toMatchObject({ id: '00sHx', rating: 1760, rd: 80, popularity: 93, plays: 1500 })
    expect(p.moves).toEqual(['e8d7', 'a2e6', 'd7d8', 'f7f8'])
    expect(p.themes).toContain('mateIn2')
  })
  it('ignora cabeçalho e linhas quebradas', () => {
    expect(parseLine('PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes')).toBeNull()
    expect(parseLine('a,b')).toBeNull()
  })
})

describe('tierOf', () => {
  const p = parseLine(line)!
  it('exige qualidade alta', () => {
    expect(tierOf(p)).toBe(0)
    expect(tierOf({ ...p, popularity: 80 })).toBeNull()
    expect(tierOf({ ...p, rating: 1900 })).toBeNull()
    expect(tierOf({ ...p, rating: 599 })).toBeNull()
  })
  it('afrouxa só abaixo de 1000', () => {
    expect(tierOf({ ...p, rating: 700, plays: 400 })).toBe(1)
    expect(tierOf({ ...p, rating: 1200, plays: 400 })).toBeNull()
  })
})

describe('isValidPuzzle', () => {
  const p = parseLine(line)!
  it('valida a sequência inteira com chess.js', () => {
    expect(isValidPuzzle(p)).toBe(true)
    expect(isValidPuzzle({ ...p, moves: ['e8d7', 'a2e6', 'd7d8', 'f7a1'] })).toBe(false)
    expect(isValidPuzzle({ ...p, fen: 'lixo' })).toBe(false)
  })
  it('exige que o adversário comece e o jogador termine', () => {
    expect(isValidPuzzle({ ...p, moves: ['e8d7', 'a2e6', 'd7d8'] })).toBe(false)
  })
  it('exige mate quando o tema diz mate', () => {
    expect(isValidPuzzle({ ...p, moves: ['e8d7', 'a2e6'] })).toBe(false)
  })
})

describe('Collector', () => {
  const p = parseLine(line)!
  const many = Array.from({ length: 3000 }, (_, i) => ({
    ...p,
    id: `x${i}`,
    rating: 1200 + (i % 100),
    themes: i % 100 === 0 ? ['endgame', 'rookEndgame'] : i % 2 ? ['endgame', 'fork'] : ['middlegame', 'pin'],
  }))
  const run = (list: typeof many) => {
    const c = new Collector({ perBand: 200, perTheme: 20, themes: ['rookEndgame', 'fork', 'pin'] })
    list.forEach((x) => c.add(x))
    return c.select(1200)
  }
  it('respeita a cota e garante temas raros', () => {
    const out = run(many)
    expect(out).toHaveLength(200)
    expect(out.filter((x) => x.themes.includes('rookEndgame')).length).toBeGreaterThanOrEqual(20)
    expect(new Set(out.map((x) => x.id)).size).toBe(200)
  })
  it('dá o mesmo resultado em qualquer ordem de leitura', () => {
    expect(run([...many].reverse()).map((x) => x.id)).toEqual(run(many).map((x) => x.id))
  })
})
