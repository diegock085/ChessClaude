import { z } from 'zod'
import { playMove, solutionMove, startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import type { AppDb } from './db'
import { getPuzzleRating, getSettings, listAttempts, listCards, listLessonProgress, listAnalysedGames, listOwnPuzzles, listSessions, listTimedRuns } from './repo'

export const SCHEMA_VERSION = 5
const APP_ID = 'treino-xadrez'
export const MAX_BACKUP_SIZE = 50_000_000

const num = z.number()
const text = z.string().max(200)

function isPlayable(puzzle: Puzzle): boolean {
  try {
    let state = startPuzzle(puzzle)
    for (let move = solutionMove(state); move; move = solutionMove(state)) {
      const outcome = playMove(state, move)
      if (outcome.result !== 'correct' && outcome.result !== 'solved') return false
      state = outcome.state
    }
    return true
  } catch {
    return false
  }
}

const puzzleSchema = z
  .object({
    id: text, fen: text, moves: z.array(z.string().max(5)).min(2).max(60), rating: num, rd: num, themes: z.array(text),
    // Vira link na tela, então só vale endereço do chess.com.
    game: z.object({ url: text.startsWith('https://www.chess.com/game/'), played: text, at: num }).optional(),
  })
  .refine(isPlayable)

const cardSchema = z.object({
  id: text,
  puzzle: puzzleSchema,
  source: z.enum(['lichess', 'partida']),
  dueAt: num,
  memory: z.object({
    stability: num, difficulty: num, state: num, scheduleStatus: text, reps: num, lapses: num,
    scheduledDays: num, learningStep: num, lastReviewAt: num.nullable(),
  }),
})

const attemptSchema = z.object({
  puzzleId: text, at: num, mode: z.enum(['adaptativo', 'tema', 'revisao', 'partida', 'relogio']), correct: z.boolean(), hint: z.boolean(),
  seconds: num, themes: z.array(text), puzzleRating: num, ratingBefore: num, ratingAfter: num,
})

const sessionSchema = z.object({
  day: z.iso.date(),
  seconds: z.object({ revisao: num.min(0), problemas: num.min(0), aula: num.min(0) }),
  done: z.object({ revisao: z.boolean(), problemas: z.boolean(), aula: z.boolean() }),
  updatedAt: num,
  completedAt: num.nullable(),
})

const timedRunSchema = z.object({
  at: num, minutes: z.union([z.literal(3), z.literal(5)]), score: num.int().min(0), mistakes: num.int().min(0).max(3),
  end: z.enum(['tempo', 'erros']),
})

const backupSchema = z.object({
  app: z.literal(APP_ID),
  // Aulas chegaram na versão 2, o treino do dia na 3, o relógio na 4 e as próprias partidas na 5: o campo ausente vira lista vazia.
  schemaVersion: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(SCHEMA_VERSION)]),
  exportedAt: num,
  data: z.object({
    settings: z.object({
      username: text,
      manualRapid: num.min(100).max(3500).nullable(),
      lastBackupAt: num.nullable(),
      // Ausente nos backups anteriores à opção de som.
      sound: z.boolean().default(true),
    }),
    puzzleRating: z
      .object({ rating: num.min(400).max(3000), rd: num.min(30).max(350), volatility: num.positive().max(1) })
      .nullable(),
    attempts: z.array(attemptSchema),
    reviewCards: z.array(cardSchema),
    lessonProgress: z
      .array(z.object({ id: text, step: num.int().min(0).max(1000), completedAt: num.nullable(), updatedAt: num }))
      .default([]),
    dailySessions: z.array(sessionSchema).default([]),
    timedRuns: z.array(timedRunSchema).default([]),
    ownPuzzles: z.array(puzzleSchema).default([]),
    analysedGames: z.array(text).default([]),
  }),
})

export type Backup = z.infer<typeof backupSchema>

export class BackupError extends Error {}

export async function createBackup(db: AppDb, now: Date): Promise<Backup> {
  const [settings, rating, attempts, reviewCards, lessonProgress, dailySessions, timedRuns, ownPuzzles, analysedGames] = await Promise.all([
    getSettings(db), getPuzzleRating(db), listAttempts(db), listCards(db), listLessonProgress(db),
    listSessions(db), listTimedRuns(db), listOwnPuzzles(db), listAnalysedGames(db),
  ])
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.getTime(),
    data: { settings, puzzleRating: rating ?? null, attempts, reviewCards, lessonProgress, dailySessions, timedRuns, ownPuzzles, analysedGames },
  }
}

/** Lê e valida o arquivo escolhido. O tamanho é conferido antes da leitura. */
export async function readBackupFile(file: Blob): Promise<Backup> {
  if (file.size > MAX_BACKUP_SIZE) throw new BackupError('O arquivo é grande demais para ser um backup deste site.')
  return parseBackup(await file.text())
}

/** Valida o conteúdo inteiro antes de qualquer gravação. */
export function parseBackup(content: string): Backup {
  let json: unknown
  try {
    json = JSON.parse(content)
  } catch {
    throw new BackupError('O arquivo não é um JSON válido. Escolha o arquivo exportado por este site.')
  }
  const version = (json as { schemaVersion?: unknown } | null)?.schemaVersion
  if (typeof version === 'number' && version > SCHEMA_VERSION) {
    throw new BackupError('O backup veio de uma versão mais nova do site. Atualize a página e tente de novo.')
  }
  const parsed = backupSchema.safeParse(json)
  if (!parsed.success) throw new BackupError('O arquivo não é um backup deste site ou está danificado.')
  return parsed.data
}

async function replaceAll(db: AppDb, { data, exportedAt }: Backup, safety: Backup | null): Promise<void> {
  const tx = db.transaction(['settings', 'puzzleRating', 'attempts', 'reviewCards', 'lessonProgress', 'dailySessions', 'timedRuns', 'ownPuzzles', 'analysedGames', 'safety'], 'readwrite')
  const attempts = tx.objectStore('attempts')
  const cards = tx.objectStore('reviewCards')
  const rating = tx.objectStore('puzzleRating')
  const lessons = tx.objectStore('lessonProgress')
  const sessions = tx.objectStore('dailySessions')
  const runs = tx.objectStore('timedRuns')
  const own = tx.objectStore('ownPuzzles')
  const analysed = tx.objectStore('analysedGames')
  await Promise.all([
    tx.objectStore('settings').put(data.settings, 'main'),
    rating.clear(),
    data.puzzleRating ? rating.put(data.puzzleRating, 'main') : undefined,
    attempts.clear(),
    ...data.attempts.map((a) => attempts.add(a)),
    cards.clear(),
    ...data.reviewCards.map((c) => cards.put(c)),
    lessons.clear(),
    // Cópias de segurança antigas podem não ter estes campos.
    ...(data.lessonProgress ?? []).map((l) => lessons.put(l)),
    sessions.clear(),
    ...(data.dailySessions ?? []).map((s) => sessions.put(s)),
    runs.clear(),
    ...(data.timedRuns ?? []).map((r) => runs.add(r)),
    own.clear(),
    ...(data.ownPuzzles ?? []).map((p) => own.put(p)),
    analysed.clear(),
    ...(data.analysedGames ?? []).map((id) => analysed.put({ id, at: exportedAt })),
    safety ? tx.objectStore('safety').put(safety, 'main') : tx.objectStore('safety').clear(),
    tx.done,
  ])
}

/** Substitui os dados atuais, guardando antes uma cópia para desfazer. */
export async function importBackup(db: AppDb, backup: Backup): Promise<void> {
  await replaceAll(db, backup, await createBackup(db, new Date()))
}

export const hasSafetyCopy = async (db: AppDb): Promise<boolean> => (await db.count('safety')) > 0

export async function restoreSafetyCopy(db: AppDb): Promise<boolean> {
  const copy = await db.get('safety', 'main')
  if (!copy) return false
  await replaceAll(db, copy, null)
  return true
}
