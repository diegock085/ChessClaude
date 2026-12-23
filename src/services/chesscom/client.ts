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

interface Deps {
  fetch: (url: string, init?: RequestInit) => Promise<Response>
  cache: CacheStore
  sleep: (ms: number) => Promise<void>
  now: () => number
}

const BASE = 'https://api.chess.com/pub/player'
const STATS_TTL = 3_600_000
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
    if (saved && now() - saved.fetchedAt < STATS_TTL) {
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

  return { rapid }
}

export const ERROR_TEXT: Record<ChessComError, string> = {
  usuario: 'O chess.com não encontrou esse usuário. Confira o nome em Ajustes.',
  bloqueio: 'O chess.com recusou a consulta. Informe seu rating em Ajustes ou tente mais tarde.',
  limite: 'O chess.com pediu uma pausa nas consultas. Tente de novo em alguns minutos.',
  servidor: 'O chess.com respondeu com erro. Tente de novo mais tarde.',
  rede: 'Sem conexão com o chess.com. Os problemas continuam funcionando.',
}
