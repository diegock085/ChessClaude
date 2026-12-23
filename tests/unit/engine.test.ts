import { describe, expect, it } from 'vitest'
import { parseInfo, scoreToCp } from '@/core/engine/uci'
import { pickHumanMove } from '@/core/engine/human'
import { createEngine, type EngineTransport } from '@/services/engine/client'

describe('parseInfo', () => {
  it('lê avaliação, variante e profundidade', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 2 score cp -34 nodes 9000 nps 1 pv e7e5 g1f3')).toEqual({
      depth: 12, rank: 2, cp: -34, mate: null, pv: ['e7e5', 'g1f3'],
    })
    expect(parseInfo('info depth 5 score mate -3 pv a1a2')).toMatchObject({ rank: 1, cp: null, mate: -3 })
  })
  it('ignora linhas sem avaliação exata', () => {
    expect(parseInfo('info string NNUE')).toBeNull()
    expect(parseInfo('info depth 9 score cp 20 lowerbound pv e2e4')).toBeNull()
    expect(parseInfo('bestmove e2e4')).toBeNull()
  })
  it('põe mates acima de qualquer vantagem, e o mais rápido primeiro', () => {
    expect(scoreToCp({ cp: null, mate: 2 })).toBeGreaterThan(scoreToCp({ cp: null, mate: 5 }))
    expect(scoreToCp({ cp: null, mate: 5 })).toBeGreaterThan(3000)
    expect(scoreToCp({ cp: null, mate: -1 })).toBeLessThan(-3000)
    expect(scoreToCp({ cp: 40, mate: null })).toBe(40)
  })
})

describe('pickHumanMove', () => {
  const lines = [['a', 50], ['b', 20], ['c', -100], ['d', -900]].map(([m, cp]) => ({ move: String(m), cp: Number(cp) }))
  const tally = (level: 'aprendiz' | 'nivel' | 'forte' | 'maximo') => {
    const n: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 }
    for (let i = 0; i < 1000; i++) n[pickHumanMove(lines, level, () => i / 1000)!]!++
    return n
  }
  it('o nível máximo joga sempre o melhor', () => {
    expect(tally('maximo').a).toBe(1000)
  })
  it('níveis baixos variam, mas nunca entregam a partida de graça', () => {
    const t = tally('aprendiz')
    expect(t.b).toBeGreaterThan(100)
    expect(t.c).toBeGreaterThan(0)
    expect(t.d).toBe(0)
  })
  it('quanto mais forte o nível, mais vezes sai o melhor lance', () => {
    expect(tally('nivel').a).toBeGreaterThan(tally('aprendiz').a!)
    expect(tally('forte').a).toBeGreaterThan(tally('nivel').a!)
  })
  it('sem lances devolve null', () => {
    expect(pickHumanMove([], 'nivel', Math.random)).toBeNull()
  })
})

function fakeEngine(reply: (cmd: string) => string[]) {
  const sent: string[] = []
  let listener: (line: string) => void = () => {}
  const transport: EngineTransport = {
    send(cmd) {
      sent.push(cmd)
      for (const line of reply(cmd)) queueMicrotask(() => listener(line))
    },
    listen(fn) { listener = fn },
    close() { sent.push('CLOSE') },
  }
  return { transport, sent }
}
const normal = (cmd: string) => {
  if (cmd === 'uci') return ['id name X', 'uciok']
  if (cmd === 'isready') return ['readyok']
  if (cmd.startsWith('go')) {
    return ['info depth 1 multipv 1 score cp 5 pv a2a3', 'info depth 8 multipv 1 score cp 30 pv e2e4 e7e5', 'info depth 8 multipv 2 score cp 10 pv d2d4', 'bestmove e2e4 ponder e7e5']
  }
  return []
}

describe('createEngine', () => {
  it('devolve as linhas mais profundas, em ordem', async () => {
    const { transport, sent } = fakeEngine(normal)
    const r = await createEngine(transport).analyse('FEN', { nodes: 1000, lines: 2 })
    expect(r.map((l) => [l.move, l.cp])).toEqual([['e2e4', 30], ['d2d4', 10]])
    expect(sent).toEqual(['uci', 'setoption name MultiPV value 2', 'isready', 'position fen FEN', 'go nodes 1000'])
  })
  it('faz uma análise por vez', async () => {
    const { transport, sent } = fakeEngine(normal)
    const engine = createEngine(transport)
    await Promise.all([engine.analyse('A', { nodes: 1, lines: 1 }), engine.analyse('B', { nodes: 1, lines: 1 })])
    expect(sent.filter((c) => /^(position|go)/.test(c))).toEqual(['position fen A', 'go nodes 1', 'position fen B', 'go nodes 1'])
  })
  it('posição encerrada devolve lista vazia', async () => {
    const { transport } = fakeEngine((c) => (c.startsWith('go') ? ['info depth 0 score mate 0', 'bestmove (none)'] : normal(c)))
    expect(await createEngine(transport).analyse('X', { nodes: 1, lines: 1 })).toEqual([])
  })
  it('falha do Worker aparece na hora', async () => {
    let fail: (cause: Error) => void = () => {}
    const transport: EngineTransport = { send: () => queueMicrotask(() => fail(new Error('quebrou'))), listen: (_, onError) => { fail = onError }, close: () => {} }
    await expect(createEngine(transport).analyse('X', { nodes: 1, lines: 1 })).rejects.toThrow('quebrou')
  })
  it('motor mudo gera erro, sem travar a tela', async () => {
    const { transport } = fakeEngine(() => [])
    await expect(createEngine(transport, 30).analyse('X', { nodes: 1, lines: 1 })).rejects.toThrow(/Stockfish/)
  })
})
