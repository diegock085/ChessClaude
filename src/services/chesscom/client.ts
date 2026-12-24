import type { Color, Game } from '@/core/stats/games'

export type ChessComError = 'usuario' | 'bloqueio' | 'limite' | 'servidor' | 'rede'

export interface CacheEntry {
  value: unknown
  fetchedAt: number
}

export interface CacheStore {
  get(key: string): Promise<CacheEntry | undefined>
  set(key: string, entry: CacheEntry): Promise<void>
}

export interface RapidResult {
  rapid: number | null
  fetchedAt: number | null
  /** Preenchido quando a busca falhou; rapid pode trazer o último valor salvo. */
  error: ChessComError | null
}

export interface GamesResult {
  games: Game[]
  /** Preenchido quando faltou algum mês; as partidas já conhecidas vêm assim mesmo. */
  error: ChessComError | null
}

interface Deps {
  fetch: (url: string, init?: RequestInit) => Promise<Response>
  cache: CacheStore
  sleep: (ms: number) => Promise<void>
  now: () => number
}

const BASE = 'https://api.chess.com/pub/player'
const FRESH = 3_600_000
const TIMEOUT = 10_000
const DEFAULT_WAIT = 5_000
const MAX_WAIT = 30_000
const USERNAME = /^[a-z0-9_-]{1,50}$/

class RequestError extends Error {
  constructor(readonly kind: ChessComError) {
    super(`chess.com: ${kind}`)
  }
}

function kindOf(status: number): ChessComError {
  if (status === 404 || status === 410) return 'usuario'
  if (status === 403) return 'bloqueio'
  return status === 429 ? 'limite' : 'servidor'
}

function readRapid(stats: unknown): number | null {
  const rating = (stats as { chess_rapid?: { last?: { rating?: unknown } } } | null)?.chess_rapid?.last?.rating
  return typeof rating === 'number' && Number.isFinite(rating) ? rating : null
}

const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'])

interface RawPlayer { username?: unknown; rating?: unknown; result?: unknown }

const GAME_URL = 'https://www.chess.com/game/'

/** Deixa só os lances do PGN: saem cabeçalhos, relógios, números e resultado. */
function readMoves(pgn: string): string {
  return pgn.replace(/^\[.*\]$/gm, '').replace(/\{[^}]*\}/g, '').replace(/\d+\.+/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, '')
    .split(/\s+/).filter(Boolean).join(' ')
}

/** Converte uma partida da API. Bullet, variantes e registros incompletos ficam de fora. */
function readGame(raw: unknown, user: string): Game | null {
  const g = (raw ?? {}) as {
    uuid?: unknown; url?: unknown; pgn?: unknown; end_time?: unknown; time_class?: unknown
    rules?: unknown; eco?: unknown; white?: RawPlayer; black?: RawPlayer
  }
  const { time_class: timeClass, end_time: end, eco } = g
  if ((timeClass !== 'rapid' && timeClass !== 'blitz') || g.rules !== 'chess' || typeof end !== 'number') return null
  const { uuid: id, url, pgn } = g
  if (typeof id !== 'string' || typeof url !== 'string' || !url.startsWith(GAME_URL)) return null
  const isUser = (p?: RawPlayer) => typeof p?.username === 'string' && p.username.toLowerCase() === user
  const color: Color = isUser(g.white) ? 'white' : 'black'
  const me = g[color]
  if (!isUser(me) || typeof me?.rating !== 'number' || typeof me.result !== 'string') return null
  const result = me.result === 'win' ? 'win' : DRAWS.has(me.result) ? 'draw' : 'loss'
  const opening = typeof eco === 'string' ? (eco.split('/openings/')[1]?.slice(0, 200) || null) : null
  return { id, url, moves: typeof pgn === 'string' ? readMoves(pgn) : '', at: end * 1000, timeClass, color, rating: me.rating, result, opening }
}

function readGames(body: unknown, user: string): Game[] {
  const list = (body as { games?: unknown } | null)?.games
  return Array.isArray(list) ? list.flatMap((g) => readGame(g, user) ?? []) : []
}

/** Meses com partidas, como "2026/01". O endereço é montado aqui, nunca copiado da resposta. */
function readMonths(body: unknown): string[] {
  const list = (body as { archives?: unknown } | null)?.archives
  if (!Array.isArray(list)) return []
  return list.flatMap((url) => (typeof url === 'string' && url.startsWith(`${BASE}/`) ? (/\/(\d{4}\/\d{2})$/.exec(url)?.[1] ?? []) : [])).sort()
}

/** Um dia de folga cobre a diferença entre o fuso da API e o do aparelho. */
function monthClosed(month: string, fetchedAt: number): boolean {
  const [year = 0, number = 0] = month.split('/').map(Number)
  return fetchedAt > Date.UTC(year, number, 2)
}

export function createChessComClient({ fetch, cache, sleep, now }: Deps) {
  let queue: Promise<unknown> = Promise.resolve()

  async function send(url: string): Promise<Response> {
    try {
      return await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) })
    } catch {
      throw new RequestError('rede')
    }
  }

  async function load(url: string): Promise<unknown> {
    let res = await send(url)
    if (res.status === 429) {
      const asked = Number(res.headers.get('Retry-After')) * 1000
      await sleep(Math.min(asked > 0 ? asked : DEFAULT_WAIT, MAX_WAIT))
      res = await send(url)
    }
    if (!res.ok) throw new RequestError(kindOf(res.status))
    try {
      return await res.json()
    } catch {
      throw new RequestError('servidor')
    }
  }

  /** A API pública limita chamadas paralelas: tudo passa por uma fila. */
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task)
    queue = run.catch(() => undefined)
    return run
  }

  async function rapid(username: string): Promise<RapidResult> {
    const user = username.trim().toLowerCase()
    if (!USERNAME.test(user)) return { rapid: null, fetchedAt: null, error: 'usuario' }
    const key = `stats/${user}`
    const saved = await cache.get(key)
    if (saved && now() - saved.fetchedAt < FRESH) {
      return { rapid: readRapid(saved.value), fetchedAt: saved.fetchedAt, error: null }
    }
    try {
      const value = await enqueue(() => load(`${BASE}/${user}/stats`))
      const fetchedAt = now()
      await cache.set(key, { value, fetchedAt })
      return { rapid: readRapid(value), fetchedAt, error: null }
    } catch (cause) {
      if (!(cause instanceof RequestError)) throw cause
      return { rapid: saved ? readRapid(saved.value) : null, fetchedAt: saved?.fetchedAt ?? null, error: cause.kind }
    }
  }

  /** Busca com cache. Na falha, usa o valor salvo e informa o motivo. */
  async function cached<T>(
    key: string, url: string, read: (body: unknown) => T, isFresh: (fetchedAt: number) => boolean,
  ): Promise<{ value: T | null; error: ChessComError | null }> {
    const saved = await cache.get(key)
    // Só este cliente grava nesta chave, sempre com o resultado de `read`.
    const old = saved ? (saved.value as T) : null
    if (saved && isFresh(saved.fetchedAt)) return { value: old, error: null }
    try {
      const value = await enqueue(async () => read(await load(url)))
      await cache.set(key, { value, fetchedAt: now() })
      return { value, error: null }
    } catch (cause) {
      if (!(cause instanceof RequestError)) throw cause
      return { value: old, error: cause.kind }
    }
  }

  /** Todas as partidas rapid e blitz. Meses encerrados são baixados uma única vez. */
  async function games(username: string): Promise<GamesResult> {
    const user = username.trim().toLowerCase()
    if (!USERNAME.test(user)) return { games: [], error: 'usuario' }
    const recent = (fetchedAt: number) => now() - fetchedAt < FRESH
    const base = `${BASE}/${user}/games`
    const months = await cached(`meses/${user}`, `${base}/archives`, readMonths, recent)
    const all: Game[] = []
    let { error } = months
    for (const month of months.value ?? []) {
      // Depois de uma falha, segue só com o que já foi salvo, sem insistir na API.
      const failed = error !== null
      const isFresh = (at: number) => failed || monthClosed(month, at) || recent(at)
      const key = `lances/${user}/${month}`
      if (failed && !(await cache.get(key))) continue
      const result = await cached(key, `${base}/${month}`, (body) => readGames(body, user), isFresh)
      all.push(...(result.value ?? []))
      error ??= result.error
    }
    return { games: all, error }
  }

  return { rapid, games }
}

export const ERROR_TEXT: Record<ChessComError, string> = {
  usuario: 'O chess.com não encontrou esse usuário. Confira o nome em Ajustes.',
  bloqueio: 'O chess.com recusou a consulta. Informe seu rating em Ajustes ou tente mais tarde.',
  limite: 'O chess.com pediu uma pausa nas consultas. Tente de novo em alguns minutos.',
  servidor: 'O chess.com respondeu com erro. Tente de novo mais tarde.',
  rede: 'Sem conexão com o chess.com. Os problemas continuam funcionando.',
}
