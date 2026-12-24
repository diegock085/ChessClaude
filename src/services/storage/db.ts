import { type DBSchema, type IDBPDatabase, openDB } from 'idb'
import type { DailySession } from '@/core/daily/session'
import type { AttemptMode, Puzzle } from '@/core/puzzle/types'
import type { GlickoRating } from '@/core/rating/glicko2'
import type { ReviewCard } from '@/core/srs/review'
import type { TimedRun } from '@/core/timed/run'
import type { CacheEntry } from '../chesscom/client'
import type { Backup } from './backup'

export interface Settings {
  username: string
  /** Rapid informado à mão; tem prioridade sobre a API. */
  manualRapid: number | null
  lastBackupAt: number | null
  sound: boolean
}

export interface Attempt {
  puzzleId: string
  at: number
  mode: AttemptMode
  correct: boolean
  hint: boolean
  seconds: number
  themes: string[]
  puzzleRating: number
  ratingBefore: number
  ratingAfter: number
}

export interface LessonProgress {
  id: string
  /** Passo em que a aula parou. */
  step: number
  completedAt: number | null
  updatedAt: number
}

interface Schema extends DBSchema {
  settings: { key: 'main'; value: Settings }
  puzzleRating: { key: 'main'; value: GlickoRating }
  attempts: { key: number; value: Attempt }
  reviewCards: { key: string; value: ReviewCard }
  chesscomCache: { key: string; value: CacheEntry }
  lessonProgress: { key: string; value: LessonProgress }
  dailySessions: { key: string; value: DailySession }
  timedRuns: { key: number; value: TimedRun }
  /** Problemas tirados das partidas do jogador. */
  ownPuzzles: { key: string; value: Puzzle }
  analysedGames: { key: string; value: { id: string; at: number } }
  safety: { key: 'main'; value: Backup }
}

export type AppDb = IDBPDatabase<Schema>
const DB_VERSION = 5

export function openAppDb(name = 'treino-xadrez'): Promise<AppDb> {
  return openDB<Schema>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('settings')
        db.createObjectStore('puzzleRating')
        db.createObjectStore('attempts', { autoIncrement: true })
        db.createObjectStore('reviewCards', { keyPath: 'id' })
        db.createObjectStore('chesscomCache')
        db.createObjectStore('safety')
      }
      if (oldVersion < 2) db.createObjectStore('lessonProgress', { keyPath: 'id' })
      if (oldVersion < 3) db.createObjectStore('dailySessions', { keyPath: 'day' })
      if (oldVersion < 4) db.createObjectStore('timedRuns', { autoIncrement: true })
      if (oldVersion < 5) {
        db.createObjectStore('ownPuzzles', { keyPath: 'id' })
        db.createObjectStore('analysedGames', { keyPath: 'id' })
      }
    },
    // Uma aba antiga cede o banco para que a versão nova do site possa atualizá-lo.
    blocking(_current, _blocked, event) {
      ;(event.target as IDBDatabase).close()
    },
  })
}
