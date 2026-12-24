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

describe('partidas', () => {
  const API = 'https://api.chess.com/pub/player/a/games'
  const raw = (over: Record<string, unknown> = {}) => ({
    uuid: 'u1', url: 'https://www.chess.com/game/live/1',
    pgn: '[Event "x"]\n[Site "y"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57.9]} 2. Nf3 1-0',
    end_time: 1000, time_class: 'rapid', rules: 'chess', eco: 'https://www.chess.com/openings/Italian-Game-4.d3',
    white: { username: 'A', rating: 1000, result: 'win' }, black: { username: 'b', rating: 990, result: 'resigned' }, ...over,
  })
  function setupGames(routes: Record<string, () => Response>, start = Date.UTC(2026, 1, 15)) {
    const map = new Map<string, { value: unknown; fetchedAt: number }>()
    const clock = { now: start }
    const fetch = vi.fn(async (url: string) => (routes[url] ?? (() => res(500)))())
    const client = createChessComClient({
      fetch, cache: { get: async (k) => map.get(k), set: async (k, v) => void map.set(k, v) }, sleep: async () => {}, now: () => clock.now,
    })
    return { client, fetch, clock, routes }
  }
  const twoMonths = () => ({
    [`${API}/archives`]: () => res(200, { archives: [`${API}/2026/01`, `${API}/2026/02`] }),
    [`${API}/2026/01`]: () => res(200, { games: [
      raw(), raw({ time_class: 'bullet' }), raw({ time_class: 'daily' }), raw({ rules: 'chess960' }), raw({ end_time: 'x' }), raw({ url: 'javascript:alert(1)' }), raw({ uuid: 7 }), null,
      raw({ time_class: 'blitz', eco: undefined, white: { username: 'b', rating: 1, result: 'stalemate' }, black: { username: 'A', rating: 800, result: 'stalemate' } }),
    ] }),
    [`${API}/2026/02`]: () => res(200, { games: [raw({ end_time: 2000, white: { username: 'a', rating: 990, result: 'timeout' } })] }),
  })

  it('normaliza rapid e blitz, e ignora bullet, variantes e registros estragados', async () => {
    const same = { id: 'u1', url: 'https://www.chess.com/game/live/1', moves: 'e4 e5 Nf3' }
    const r = await setupGames(twoMonths()).client.games('A')
    expect(r).toEqual({ error: null, games: [
      { ...same, at: 1_000_000, timeClass: 'rapid', color: 'white', rating: 1000, result: 'win', opening: 'Italian-Game-4.d3' },
      { ...same, at: 1_000_000, timeClass: 'blitz', color: 'black', rating: 800, result: 'draw', opening: null },
      { ...same, at: 2_000_000, timeClass: 'rapid', color: 'white', rating: 990, result: 'loss', opening: 'Italian-Game-4.d3' },
    ] })
  })
  it('mês encerrado não é baixado de novo; o atual vence em uma hora', async () => {
    const { client, fetch, clock } = setupGames(twoMonths())
    await client.games('a')
    expect(fetch).toHaveBeenCalledTimes(3)
    await client.games('a')
    expect(fetch).toHaveBeenCalledTimes(3)
    clock.now += 3_700_000
    await client.games('a')
    expect(fetch.mock.calls.slice(3).map(([u]) => u)).toEqual([`${API}/archives`, `${API}/2026/02`])
  })
  it('mês baixado antes de acabar é completado depois da virada', async () => {
    const { client, fetch, clock } = setupGames(twoMonths(), Date.UTC(2026, 1, 28, 23, 50))
    await client.games('a')
    clock.now = Date.UTC(2026, 2, 10)
    await client.games('a')
    expect(fetch.mock.calls.filter(([u]) => u.endsWith('/2026/02'))).toHaveLength(2)
  })
  it('falha no meio devolve o que já existe, com o motivo', async () => {
    const { client, routes } = setupGames(twoMonths())
    routes[`${API}/2026/02`] = () => res(500)
    const r = await client.games('a')
    expect(r.error).toBe('servidor')
    expect(r.games).toHaveLength(2)
  })
  it('sem rede, usa tudo o que foi salvo', async () => {
    const { client, routes, clock } = setupGames(twoMonths())
    await client.games('a')
    clock.now += 3_700_000
    for (const k of Object.keys(routes)) routes[k] = () => { throw new TypeError('x') }
    expect(await client.games('a')).toMatchObject({ error: 'rede', games: { length: 3 } })
  })
  it('só segue endereços da própria API', async () => {
    const { client, fetch, routes } = setupGames({})
    routes[`${API}/archives`] = () => res(200, { archives: ['https://evil.example/2026/01', 7] })
    expect(await client.games('a')).toEqual({ games: [], error: null })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect((await client.games('../x')).error).toBe('usuario')
  })
})
