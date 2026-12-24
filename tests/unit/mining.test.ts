import { Chess } from 'chess.js'
import { describe, expect, it, vi } from 'vitest'
import { type Analyse, mineGame, type MinedLine, winChance } from '@/core/mining/mine'
import { nextOwnPuzzle } from '@/core/mining/queue'
import { gamePhase, themesOf } from '@/core/mining/themes'
import { playMove, solutionMove, startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import type { Game } from '@/core/stats/games'
import { createMiner } from '@/services/mining/miner'

/** As pretas largam a dama em g5 e as brancas jogam h3. As avaliações são do motor de mentira abaixo. */
const MOVES = 'e4 e5 Nf3 d6 d4 Qg5 h3 Qe7'
const game = (over: Partial<Game> = {}): Game => ({
  id: 'abc', url: 'https://www.chess.com/game/live/1', moves: MOVES, at: 5, timeClass: 'rapid', color: 'white',
  rating: 1000, result: 'win', opening: null, ...over,
})
const fenAfter = (moves: string) => {
  const chess = new Chess()
  for (const m of moves.split(' ')) chess.move(m)
  return chess.fen()
}
const line = (move: string, cp: number, mate: number | null = null): MinedLine => ({ move, cp, mate, pv: [move] })
const BEFORE = fenAfter('e4 e5 Nf3 d6 d4 Qg5')

/** Motor de mentira: tudo igual, menos as posições informadas. */
function fake(known: Record<string, MinedLine[]>): Analyse {
  return async (fen, { lines }) => (known[fen] ?? (fen.includes(' w ') ? [line('a2a3', 0), line('a2a4', 0)] : [line('a7a6', 0), line('a7a5', 0)])).slice(0, lines)
}
const clear = { [BEFORE]: [line('f3g5', 900), line('c1g5', 300)] }

describe('problemas das partidas', () => {
  it('erro grave com lance único vira problema, começando pelo lance do adversário', async () => {
    const [p, ...rest] = (await mineGame(game(), fake(clear)))!
    expect(rest).toEqual([])
    expect(p).toMatchObject({ id: 'p-abc-6', moves: ['d8g5', 'f3g5'], rating: 1000, game: { url: game().url, played: 'h3', at: 5 } })
    const start = startPuzzle(p!)
    expect(start.fen).toBe(BEFORE)
    expect(playMove(start, solutionMove(start)!).result).toBe('solved')
  })
  it('dois lances bons não viram problema', async () => {
    expect(await mineGame(game(), fake({ [BEFORE]: [line('f3g5', 900), line('c1g5', 850)] }))).toEqual([])
  })
  it('posição já perdida ou ainda ganha depois do erro não vira problema', async () => {
    const after = fenAfter('e4 e5 Nf3 d6 d4 Qg5 h3')
    expect(await mineGame(game(), fake({ [BEFORE]: [line('f3g5', -500), line('c1g5', -900)], [after]: [line('a7a6', 1000)] }))).toEqual([])
    expect(await mineGame(game(), fake({ ...clear, [after]: [line('a7a6', -400)] }))).toEqual([])
  })
  it('a análise profunda pode desmentir a rápida', async () => {
    const analyse: Analyse = async (fen, o) => (fen === BEFORE && o.lines === 1 ? [line('f3g5', 900)] : fake({})(fen, o))
    expect(await mineGame(game(), analyse)).toEqual([])
  })
  it('se a análise profunda escolhe o lance jogado, não houve erro', async () => {
    expect(await mineGame(game(), fake({ [BEFORE]: [line('h2h3', 900), line('c1g5', 0)] }))).toEqual([])
  })
  it('só olha os erros do próprio jogador', async () => {
    expect(await mineGame(game({ color: 'black' }), fake(clear))).toEqual([])
  })
  it('continua a solução enquanto o lance seguinte também for único', async () => {
    const taken = fenAfter('e4 e5 Nf3 d6 d4 Qg5 Nxg5')
    const second = fenAfter('e4 e5 Nf3 d6 d4 Qg5 Nxg5 h6')
    const known = { ...clear, [taken]: [line('h7h6', -900)], [second]: [line('g5f3', 900), line('g5h3', 100)] }
    expect((await mineGame(game(), fake(known)))![0]!.moves).toEqual(['d8g5', 'f3g5', 'h7h6', 'g5f3'])
  })
  it('partida curta, vazia ou ilegível não quebra a fila', async () => {
    for (const moves of ['', 'e4 e5', 'e4 xx9 Nf3', 'e4 e5 Ke5']) expect(await mineGame(game({ moves }), fake({}))).toEqual([])
  })
  it('para no meio quando pedem pausa', async () => {
    let calls = 0
    const analyse: Analyse = async (fen, o) => { calls++; return fake(clear)(fen, o) }
    expect(await mineGame(game(), analyse, () => calls >= 2)).toBeNull()
    expect(calls).toBe(2)
  })
  it('chance de vitória é simétrica e satura', () => {
    expect(winChance(0)).toBe(0.5)
    expect(winChance(300) + winChance(-300)).toBeCloseTo(1)
    expect(winChance(9990)).toBeGreaterThan(0.99)
  })
})

describe('fase e tema', () => {
  it('reconhece a fase pelas peças e pelo lance', () => {
    expect(gamePhase(BEFORE)).toBe('opening')
    expect(gamePhase('r4rk1/pp3ppp/2n1bn2/3p4/3P4/2N1BN2/PP3PPP/R4RK1 w - - 0 16')).toBe('middlegame')
    expect(gamePhase('8/5pk1/8/8/8/8/1R3PK1/3r4 w - - 0 40')).toBe('endgame')
  })
  it('peça pendurada, garfo, mate e tipo de final', () => {
    expect(themesOf('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 40', line('d1d5', 500))).toEqual(['endgame', 'hangingPiece'])
    expect(themesOf('8/8/8/r3k3/8/2N5/8/4K3 w - - 0 40', line('c3e4', 0))).not.toContain('fork')
    expect(themesOf('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 40', line('d5c7', 300))).toContain('fork')
    expect(themesOf('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30', line('d1d8', 9990, 1))).toEqual(['endgame', 'rookEndgame', 'mateIn1'])
    expect(themesOf('8/8/4k3/8/4P3/4K3/8/8 w - - 0 60', line('e3d4', 0))).toEqual(['endgame', 'pawnEndgame', 'defensiveMove'])
    expect(themesOf('8/P7/4k3/8/8/4K3/8/8 w - - 0 60', line('a7a8q', 900))).toContain('promotion')
  })
})

describe('fila das próprias partidas', () => {
  const own = (id: string, at: number) => ({ id, game: { url: '', played: '', at } }) as Puzzle
  it('mais recentes primeiro, sem repetir os já tentados', () => {
    const list = [own('a', 1), own('b', 3), own('c', 2)]
    expect(nextOwnPuzzle(list, [])?.id).toBe('b')
    expect(nextOwnPuzzle(list, [{ puzzleId: 'b' }])?.id).toBe('c')
    expect(nextOwnPuzzle(list, [{ puzzleId: 'b' }], 'a')?.id).toBe('a')
    expect(nextOwnPuzzle([], [])).toBeNull()
  })
})

describe('análise em lotes', () => {
  function setup(fail: (call: number) => boolean = () => false) {
    const saved: string[] = []
    const close = vi.fn()
    let call = 0
    const openEngine = vi.fn(() => ({
      close,
      analyse: async (fen: string, o: { nodes: number; lines: number }) => {
        if (fail(call++)) throw new Error('motor caiu')
        return fake(clear)(fen, o)
      },
    }))
    const miner = createMiner({ openEngine, save: async (id) => void saved.push(id) })
    return { miner, saved, openEngine, close }
  }
  const games = [1, 2, 3].map((n) => game({ id: `g${n}`, at: n }))

  it('analisa da mais recente para a mais antiga, até o limite, e fecha o motor', async () => {
    const { miner, saved, close } = setup()
    const seen: number[] = []
    expect(await miner.run(games, 2, (p) => seen.push(p.done))).toBe('fim')
    expect(saved).toEqual(['g3', 'g2'])
    expect(seen).toEqual([1, 2])
    expect(close).toHaveBeenCalledTimes(1)
  })
  it('pausa sem salvar a partida pela metade; retomar recomeça por ela', async () => {
    const { miner, saved } = setup()
    const run = miner.run(games, 3, () => miner.pause())
    expect(await run).toBe('pausa')
    expect(saved).toEqual(['g3'])
    expect(await miner.run(games.filter((g) => !saved.includes(g.id)), 3, () => {})).toBe('fim')
    expect(saved).toEqual(['g3', 'g2', 'g1'])
  })
  it('motor que cai uma vez é reaberto; se cair de novo, avisa', async () => {
    const once = setup((n) => n === 1)
    expect(await once.miner.run(games, 1, () => {})).toBe('fim')
    expect(once.openEngine).toHaveBeenCalledTimes(2)
    const always = setup(() => true)
    await expect(always.miner.run(games, 1, () => {})).rejects.toThrow('motor caiu')
    expect(always.saved).toEqual([])
  })
})
