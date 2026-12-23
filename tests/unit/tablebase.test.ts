import { describe, expect, it, vi } from 'vitest'
import { createTablebase } from '@/services/tablebase/client'

const kpk = '8/8/4k3/8/4K3/4P3/8/8 b - - 0 1'
const body = { category: 'loss', moves: [{ uci: 'e6d6', category: 'win' }, { uci: 'e6f6', category: 'win' }] }
const ok = (b: unknown = body) => vi.fn(async () => new Response(JSON.stringify(b)))

describe('tablebase', () => {
  it('dá o resultado para quem joga e o lance mais resistente, com cache', async () => {
    const fetch = ok()
    const tb = createTablebase(fetch)
    expect(await tb.probe(kpk)).toEqual({ verdict: 'loss', best: 'e6d6', holding: ['e6d6', 'e6f6'] })
    await tb.probe(kpk)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith('https://tablebase.lichess.ovh/standard?fen=8/8/4k3/8/4K3/4P3/8/8_b_-_-_0_1', expect.anything())
  })
  it('separa os lances que mantêm o resultado', async () => {
    const draw = { category: 'draw', moves: [{ uci: 'a1a2', category: 'draw' }, { uci: 'a1b1', category: 'win' }, { uci: 'a1b2', category: 'blessed-loss' }] }
    expect((await createTablebase(ok(draw)).probe(kpk))?.holding).toEqual(['a1a2', 'a1b2'])
  })
  it('trata vitória anulada pelos 50 lances como empate', async () => {
    expect((await createTablebase(ok({ category: 'cursed-win', moves: [] })).probe(kpk))?.verdict).toBe('draw')
  })
  it('não consulta posições com mais de 7 peças', async () => {
    const fetch = ok()
    expect(await createTablebase(fetch).probe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('em falha devolve null, para o motor assumir, e tenta de novo depois', async () => {
    let fail = true
    const good = ok()
    const tb = createTablebase(async () => { if (fail) throw new TypeError('rede'); return good() })
    expect(await tb.probe(kpk)).toBeNull()
    fail = false
    expect((await tb.probe(kpk))?.verdict).toBe('loss')
    expect(await createTablebase(async () => new Response('', { status: 429 })).probe(kpk)).toBeNull()
    expect(await createTablebase(ok({ category: 'unknown', moves: [] })).probe(kpk)).toBeNull()
  })
})
