import { describe, expect, it, vi } from 'vitest'
import { type CacheStore, createChessComClient } from '@/services/chesscom/client'

const stats = { chess_rapid: { last: { rating: 1045, date: 1, rd: 51 } }, chess_blitz: {} }
const res = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers })

function setup(replies: (Response | Error)[]) {
  const map = new Map<string, { value: unknown; fetchedAt: number }>()
  const cache: CacheStore = { get: async (k) => map.get(k), set: async (k, v) => void map.set(k, v) }
  const clock = { now: 1_000_000 }
  const sleep = vi.fn(async (ms: number) => { clock.now += ms })
  const fetch = vi.fn(async () => {
    const r = replies.shift() ?? new Error('sem resposta')
    if (r instanceof Error) throw r
    return r
  })
  return { client: createChessComClient({ fetch, cache, sleep, now: () => clock.now }), fetch, sleep, clock }
}

describe('rating rapid', () => {
  it('busca e normaliza o usuário', async () => {
    const { client, fetch } = setup([res(200, stats)])
    expect(await client.rapid(' DanHeuris ')).toMatchObject({ rapid: 1045, error: null })
    expect(fetch).toHaveBeenCalledWith('https://api.chess.com/pub/player/danheuris/stats', expect.anything())
  })
  it('usa o cache por uma hora', async () => {
    const { client, fetch, clock } = setup([res(200, stats), res(200, stats)])
    await client.rapid('a')
    await client.rapid('a')
    expect(fetch).toHaveBeenCalledTimes(1)
    clock.now += 3_700_000
    await client.rapid('a')
    expect(fetch).toHaveBeenCalledTimes(2)
  })
  it('jogador sem partidas rapid', async () => {
    expect(await setup([res(200, {})]).client.rapid('a')).toMatchObject({ rapid: null, error: null })
  })
  it.each([
    [res(404), 'usuario'],
    [res(403, '<html>'), 'bloqueio'],
    [res(500), 'servidor'],
    [res(200, '<html>'), 'servidor'],
    [new TypeError('Failed to fetch'), 'rede'],
  ])('explica a falha %#', async (reply, kind) => {
    expect(await setup([reply]).client.rapid('a')).toMatchObject({ rapid: null, error: kind })
  })
  it('na falha devolve o último valor salvo', async () => {
    const { client, clock } = setup([res(200, stats), new TypeError('x')])
    const first = await client.rapid('a')
    clock.now += 3_700_000
    expect(await client.rapid('a')).toEqual({ rapid: 1045, fetchedAt: first.fetchedAt, error: 'rede' })
  })
  it('espera e tenta mais uma vez após 429', async () => {
    const a = setup([res(429, {}, { 'Retry-After': '3' }), res(200, stats)])
    expect((await a.client.rapid('a')).rapid).toBe(1045)
    expect(a.sleep).toHaveBeenCalledWith(3000)
    const b = setup([res(429), res(429)])
    expect((await b.client.rapid('a')).error).toBe('limite')
  })
  it('recusa nomes que não são de usuário, sem chamar a API', async () => {
    const { client, fetch } = setup([])
    expect((await client.rapid('../titled/GM')).error).toBe('usuario')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('faz uma requisição por vez', async () => {
    let active = 0
    let peak = 0
    const fetch = async () => {
      peak = Math.max(peak, ++active)
      await new Promise((r) => setTimeout(r, 5))
      active--
      return res(200, stats)
    }
    const client = createChessComClient({
      fetch, cache: { get: async () => undefined, set: async () => {} }, sleep: async () => {}, now: Date.now,
    })
    await Promise.all([client.rapid('a'), client.rapid('b'), client.rapid('c')])
    expect(peak).toBe(1)
  })
})
