import { type DailySession, newSession } from '@/core/daily/session'
import type { AttemptMode, Puzzle } from '@/core/puzzle/types'
import { type GlickoRating, INITIAL_RD, INITIAL_VOLATILITY, updatePuzzleRating } from '@/core/rating/glicko2'
import { startingPuzzleRating } from '@/core/rating/start'
import { gradeFor, newReviewCard, type ReviewCard, reviewCard } from '@/core/srs/review'
import type { TimedRun } from '@/core/timed/run'
import type { AppDb, Attempt, LessonProgress, Settings } from './db'

export const DEFAULT_SETTINGS: Settings = { username: 'danheuris', manualRapid: null, lastBackupAt: null, sound: true }

export async function getSettings(db: AppDb): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...(await db.get('settings', 'main')) }
}

export async function saveSettings(db: AppDb, patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings(db)), ...patch }
  await db.put('settings', next, 'main')
  return next
}

export const getPuzzleRating = (db: AppDb): Promise<GlickoRating | undefined> => db.get('puzzleRating', 'main')

/** Cria o rating na primeira visita. Depois disso, só os problemas o alteram. */
export async function ensurePuzzleRating(db: AppDb, rapid: number | null): Promise<GlickoRating> {
  const saved = await getPuzzleRating(db)
  if (saved) return saved
  const created = { rating: startingPuzzleRating(rapid), rd: INITIAL_RD, volatility: INITIAL_VOLATILITY }
  await db.put('puzzleRating', created, 'main')
  return created
}

export const listAttempts = (db: AppDb): Promise<Attempt[]> => db.getAll('attempts')
export const listCards = (db: AppDb): Promise<ReviewCard[]> => db.getAll('reviewCards')

export const listLessonProgress = (db: AppDb): Promise<LessonProgress[]> => db.getAll('lessonProgress')

/** Guarda onde a aula parou. Rever uma aula concluída não apaga a conclusão. */
export async function saveLessonStep(db: AppDb, id: string, step: number, completed: boolean, now: Date): Promise<void> {
  const tx = db.transaction('lessonProgress', 'readwrite')
  const saved = await tx.store.get(id)
  const at = now.getTime()
  await tx.store.put({ id, step, completedAt: saved?.completedAt ?? (completed ? at : null), updatedAt: at })
  await tx.done
}

export const listSessions = (db: AppDb): Promise<DailySession[]> => db.getAll('dailySessions')

/** Aplica uma mudança à sessão do dia numa só transação, para que nenhuma gravação se perca. */
export async function updateSession(
  db: AppDb, day: string, now: Date, change: (session: DailySession) => DailySession,
): Promise<DailySession> {
  const tx = db.transaction('dailySessions', 'readwrite')
  const next = change((await tx.store.get(day)) ?? newSession(now, day))
  await tx.store.put(next)
  await tx.done
  return next
}

export const listTimedRuns = (db: AppDb): Promise<TimedRun[]> => db.getAll('timedRuns')
export const saveTimedRun = async (db: AppDb, run: TimedRun): Promise<void> => void (await db.add('timedRuns', run))

export const listOwnPuzzles = (db: AppDb): Promise<Puzzle[]> => db.getAll('ownPuzzles')
export const listAnalysedGames = (db: AppDb): Promise<string[]> => db.getAllKeys('analysedGames')

/** Problemas e marca de "já analisada" vão juntos: uma partida nunca fica pela metade. */
export async function saveAnalysedGame(db: AppDb, id: string, puzzles: readonly Puzzle[], now: Date): Promise<void> {
  const tx = db.transaction(['ownPuzzles', 'analysedGames'], 'readwrite')
  await Promise.all([
    ...puzzles.map((p) => tx.objectStore('ownPuzzles').put(p)),
    tx.objectStore('analysedGames').put({ id, at: now.getTime() }),
    tx.done,
  ])
}

export interface AttemptInput {
  puzzle: Puzzle
  mode: AttemptMode
  correct: boolean
  hint: boolean
  seconds: number
  now: Date
}

async function nextCard(db: AppDb, input: AttemptInput): Promise<ReviewCard | null> {
  const { puzzle, mode, now } = input
  const existing = await db.get('reviewCards', puzzle.id)
  const clean = input.correct && !input.hint
  if (existing) {
    // Reencontrar por acaso um problema já agendado só importa se houve erro.
    return mode === 'revisao' || !clean ? reviewCard(existing, gradeFor(input), now) : null
  }
  // Erro de partida real volta sempre: acertar agora só aumenta o prazo.
  if (puzzle.game) return newReviewCard(puzzle, 'partida', now, gradeFor(input))
  return clean ? null : newReviewCard(puzzle, 'lichess', now)
}

/** Grava a tentativa, o rating e a revisão de uma vez. */
export async function recordAttempt(db: AppDb, input: AttemptInput): Promise<{ before: number; after: number }> {
  const { puzzle, mode, correct, hint, seconds, now } = input
  const current = await ensurePuzzleRating(db, null)
  const next = mode === 'adaptativo' ? updatePuzzleRating(current, puzzle, correct && !hint) : current
  // Calculado antes da transação: o IndexedDB fecha transações durante esperas externas.
  const card = await nextCard(db, input)

  const tx = db.transaction(['attempts', 'puzzleRating', 'reviewCards'], 'readwrite')
  await Promise.all([
    tx.objectStore('attempts').add({
      puzzleId: puzzle.id, at: now.getTime(), mode, correct, hint, seconds,
      themes: puzzle.themes, puzzleRating: puzzle.rating, ratingBefore: current.rating, ratingAfter: next.rating,
    }),
    tx.objectStore('puzzleRating').put(next, 'main'),
    card ? tx.objectStore('reviewCards').put(card) : undefined,
    tx.done,
  ])
  return { before: current.rating, after: next.rating }
}

/** Recomeça a calibração. O histórico de tentativas continua salvo. */
export async function resetPuzzleRating(db: AppDb, rapid: number | null): Promise<GlickoRating> {
  await db.delete('puzzleRating', 'main')
  return ensurePuzzleRating(db, rapid)
}
