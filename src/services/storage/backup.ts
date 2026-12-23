import { z } from 'zod'
import { playMove, solutionMove, startPuzzle } from '@/core/puzzle/session'
import type { Puzzle } from '@/core/puzzle/types'
import type { AppDb } from './db'
import { getPuzzleRating, getSettings, listAttempts, listCards } from './repo'

export const SCHEMA_VERSION = 1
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
  puzzleId: text, at: num, mode: z.enum(['adaptativo', 'tema', 'revisao']), correct: z.boolean(), hint: z.boolean(),
  seconds: num, themes: z.array(text), puzzleRating: num, ratingBefore: num, ratingAfter: num,
})

const backupSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.literal(SCHEMA_VERSION),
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
  }),
})

export type Backup = z.infer<typeof backupSchema>

export class BackupError extends Error {}

export async function createBackup(db: AppDb, now: Date): Promise<Backup> {
  const [settings, rating, attempts, reviewCards] = await Promise.all([
    getSettings(db), getPuzzleRating(db), listAttempts(db), listCards(db),
  ])
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.getTime(),
    data: { settings, puzzleRating: rating ?? null, attempts, reviewCards },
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

async function replaceAll(db: AppDb, { data }: Backup, safety: Backup | null): Promise<void> {
  const tx = db.transaction(['settings', 'puzzleRating', 'attempts', 'reviewCards', 'safety'], 'readwrite')
  const attempts = tx.objectStore('attempts')
  const cards = tx.objectStore('reviewCards')
  const rating = tx.objectStore('puzzleRating')
  await Promise.all([
    tx.objectStore('settings').put(data.settings, 'main'),
    rating.clear(),
    data.puzzleRating ? rating.put(data.puzzleRating, 'main') : undefined,
    attempts.clear(),
    ...data.attempts.map((a) => attempts.add(a)),
    cards.clear(),
    ...data.reviewCards.map((c) => cards.put(c)),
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
