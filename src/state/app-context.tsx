'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { DailySession } from '@/core/daily/session'
import type { GlickoRating } from '@/core/rating/glicko2'
import type { TimedRun } from '@/core/timed/run'
import type { Puzzle } from '@/core/puzzle/types'
import type { ReviewCard } from '@/core/srs/review'
import { createChessComClient, type GamesResult, type RapidResult } from '@/services/chesscom/client'
import { createPuzzleLoader } from '@/services/puzzles/loader'
import { type AppDb, type Attempt, type LessonProgress, openAppDb, type Settings } from '@/services/storage/db'
import {
  ensurePuzzleRating, getPuzzleRating, getSettings, listAttempts, listCards, listLessonProgress, listAnalysedGames, listOwnPuzzles, listSessions,
  listTimedRuns, resetPuzzleRating, updateSession,
} from '@/services/storage/repo'
import { createLatestRead } from './latest-read'

export const puzzleLoader = createPuzzleLoader((url) => fetch(url))

export interface AppData {
  db: AppDb
  settings: Settings
  rating: GlickoRating
  attempts: Attempt[]
  cards: ReviewCard[]
  lessons: LessonProgress[]
  sessions: DailySession[]
  timedRuns: TimedRun[]
  /** Problemas tirados das partidas do jogador. */
  ownPuzzles: Puzzle[]
  /** Ids das partidas que o motor já examinou. */
  analysedGames: string[]
  rapid: RapidResult
  /** Relê os dados salvos depois de uma gravação. */
  refresh: () => Promise<void>
  /** Consulta de novo o chess.com, por exemplo após trocar o usuário. */
  refreshRapid: () => Promise<RapidResult>
  /** Partidas rapid e blitz do usuário, com cache. */
  fetchGames: () => Promise<GamesResult>
  /** Grava uma mudança no treino do dia. */
  changeSession: (day: string, change: (session: DailySession) => DailySession) => Promise<DailySession>
}

type Actions = Pick<AppData, 'refresh' | 'refreshRapid' | 'fetchGames' | 'changeSession'>
type Snapshot = Omit<AppData, keyof Actions>
type AppState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: Snapshot }

const AppContext = createContext<{ state: AppState; actions: Actions } | null>(null)

interface Connection {
  db: AppDb
  chesscom: ReturnType<typeof chessComFor>
}

const NO_RAPID: RapidResult = { rapid: null, fetchedAt: null, error: null }

function chessComFor(db: AppDb) {
  return createChessComClient({
    fetch: (url, init) => fetch(url, init),
    cache: {
      get: (key) => db.get('chesscomCache', key),
      set: async (key, entry) => void (await db.put('chesscomCache', entry, key)),
    },
    sleep: wait,
    now: Date.now,
  })
}

async function readSaved(db: AppDb, rapid: RapidResult): Promise<Snapshot | null> {
  const [settings, rating, attempts, cards, lessons, sessions, timedRuns, ownPuzzles, analysedGames] = await Promise.all([
    getSettings(db), getPuzzleRating(db), listAttempts(db), listCards(db), listLessonProgress(db),
    listSessions(db), listTimedRuns(db), listOwnPuzzles(db), listAnalysedGames(db),
  ])
  return rating ? { db, settings, rating, attempts, cards, lessons, sessions, timedRuns, ownPuzzles, analysedGames, rapid } : null
}

async function fetchRapid({ db, chesscom }: Connection): Promise<RapidResult> {
  const { username } = await getSettings(db)
  return username ? chesscom.rapid(username) : NO_RAPID
}

const FIRST_VISIT_WAIT = 2_500
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Só a primeira visita espera o chess.com, e por pouco tempo: o rapid define o ponto de partida. */
async function loadFirst(connection: Connection): Promise<Snapshot> {
  const saved = await readSaved(connection.db, NO_RAPID)
  if (saved) return saved
  const { manualRapid } = await getSettings(connection.db)
  const rapid = await Promise.race([fetchRapid(connection), wait(FIRST_VISIT_WAIT).then(() => NO_RAPID)])
  await ensurePuzzleRating(connection.db, manualRapid ?? rapid.rapid)
  const created = await readSaved(connection.db, rapid)
  if (!created) throw new Error('O rating não foi salvo')
  return created
}

/** Enquanto não há problemas adaptativos, o ponto de partida ainda acompanha o rapid. */
async function alignStart(db: AppDb, rapid: number | null): Promise<void> {
  const value = (await getSettings(db)).manualRapid ?? rapid
  if (value === null || (await listAttempts(db)).some((a) => a.mode === 'adaptativo')) return
  await resetPuzzleRating(db, value)
}

/** Uma conexão por aba, criada só no navegador. */
let connection: Promise<Connection> | undefined
const connect = () => (connection ??= openAppDb().then((db) => ({ db, chesscom: chessComFor(db) })))
const saved = createLatestRead(async () => readSaved((await connect()).db, NO_RAPID))

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({ status: 'loading' })

  const refresh = useCallback(async () => {
    const next = await saved.read()
    setState((old) => {
      if (!next) return old
      return { status: 'ready', data: old.status === 'ready' ? { ...next, rapid: old.data.rapid } : next }
    })
  }, [])

  const refreshRapid = useCallback(async () => {
    const connection = await connect()
    const rapid = await fetchRapid(connection)
    await alignStart(connection.db, rapid.rapid)
    const data = await saved.read()
    setState((old) => {
      if (data) return { status: 'ready', data: { ...data, rapid } }
      return old.status === 'ready' ? { status: 'ready', data: { ...old.data, rapid } } : old
    })
    return rapid
  }, [])

  const fetchGames = useCallback(async (): Promise<GamesResult> => {
    const { db, chesscom } = await connect()
    const { username } = await getSettings(db)
    return username ? chesscom.games(username) : { games: [], error: null }
  }, [])

  const changeSession = useCallback<Actions['changeSession']>(async (day, change) => {
    const { db } = await connect()
    const next = await updateSession(db, day, new Date(), change)
    saved.changed()
    setState((old) => {
      if (old.status !== 'ready') return old
      const sessions = [...old.data.sessions.filter((s) => s.day !== day), next]
      return { status: 'ready', data: { ...old.data, sessions } }
    })
    return next
  }, [])

  useEffect(() => {
    let active = true
    connect()
      .then(loadFirst)
      .then((data) => {
        if (!active) return
        setState({ status: 'ready', data })
        return refreshRapid()
      })
      .catch((cause: unknown) => {
        console.error('Falha ao abrir os dados salvos', cause)
        if (active) setState({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [refreshRapid])

  const actions = useMemo(() => ({ refresh, refreshRapid, fetchGames, changeSession }), [refresh, refreshRapid, fetchGames, changeSession])
  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <AppContext value={value}>{children}</AppContext>
}

const DataContext = createContext<AppData | null>(null)

/** Mostra o conteúdo quando os dados salvos estão prontos. */
export function WithAppData({ children }: { children: React.ReactNode }) {
  const app = useContext(AppContext)
  if (!app) throw new Error('WithAppData precisa do AppProvider')
  const { state, actions } = app
  const data = useMemo(() => (state.status === 'ready' ? { ...state.data, ...actions } : null), [state, actions])
  if (state.status === 'error') {
    return (
      <div className="px-5 py-10" role="alert">
        <h1 className="text-4xl">Não foi possível abrir seus dados</h1>
        <p className="mt-3 max-w-prose text-osso-fosco">
          O navegador bloqueou o armazenamento. Saia da navegação privada e recarregue a página.
        </p>
      </div>
    )
  }
  if (!data) return <p className="px-5 py-10 text-osso-fosco">Arrumando as peças…</p>
  return <DataContext value={data}>{children}</DataContext>
}

export function useAppData(): AppData {
  const data = useContext(DataContext)
  if (!data) throw new Error('useAppData precisa do WithAppData')
  return data
}
