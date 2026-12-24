import { DefaultScheduler, Rating } from 'ts-fsrs'
import type { Puzzle } from '../puzzle/types'

export type Grade = 'again' | 'hard' | 'good'
export type ReviewSource = 'lichess' | 'partida'

/** Memória FSRS guardada como números, para sobreviver ao backup em JSON. */
interface Memory {
  stability: number
  difficulty: number
  state: number
  scheduleStatus: string
  reps: number
  lapses: number
  scheduledDays: number
  learningStep: number
  lastReviewAt: number | null
}

export interface ReviewCard {
  id: string
  puzzle: Puzzle
  source: ReviewSource
  dueAt: number
  memory: Memory
}

const SLOW_SECONDS = 90
const GRADES = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good } as const

let schedulerPromise: ReturnType<typeof createScheduler> | undefined
const createScheduler = () => DefaultScheduler({ version: 'FSRS-6', enableShortTerm: false, enableFuzz: false })
const getScheduler = () => (schedulerPromise ??= createScheduler())
type FsrsCard = ReturnType<Awaited<ReturnType<typeof createScheduler>>['newCard']>

export function gradeFor(r: { correct: boolean; hint: boolean; seconds: number }): Grade {
  if (!r.correct) return 'again'
  return r.hint || r.seconds > SLOW_SECONDS ? 'hard' : 'good'
}

function startOfDay(date: Date, addDays = 0): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + addDays).getTime()
}

/** Vence no início do dia local, a qualquer hora em que se treine, e nunca no mesmo dia. */
function pack(id: string, puzzle: Puzzle, source: ReviewSource, card: FsrsCard, now: Date): ReviewCard {
  const { dueAt, lastReviewAt } = card
  return {
    id,
    puzzle,
    source,
    dueAt: Math.max(startOfDay(dueAt), startOfDay(now, 1)),
    memory: {
      stability: card.stability,
      difficulty: card.difficulty,
      state: card.state,
      scheduleStatus: card.scheduleStatus,
      reps: card.reps,
      lapses: card.lapses,
      scheduledDays: card.scheduledDays,
      learningStep: card.learningStep,
      lastReviewAt: lastReviewAt?.getTime() ?? null,
    },
  }
}

function unpack(card: ReviewCard): FsrsCard {
  const { lastReviewAt, ...memory } = card.memory
  return {
    ...memory,
    cardId: card.id,
    dueAt: new Date(card.dueAt),
    lastReviewAt: lastReviewAt === null ? null : new Date(lastReviewAt),
  } as unknown as FsrsCard
}

/** Cria o cartão de um problema novo, por padrão um que acabou de ser errado. */
export async function newReviewCard(puzzle: Puzzle, source: ReviewSource, now: Date, grade: Grade = 'again'): Promise<ReviewCard> {
  const scheduler = await getScheduler()
  const { card } = scheduler.review({ card: scheduler.newCard({ now }), grade: GRADES[grade], now })
  return pack(puzzle.id, puzzle, source, card, now)
}

export async function reviewCard(card: ReviewCard, grade: Grade, now: Date): Promise<ReviewCard> {
  const scheduler = await getScheduler()
  const result = scheduler.review({ card: unpack(card), grade: GRADES[grade], now })
  return pack(card.id, card.puzzle, card.source, result.card, now)
}

export function dueCards(cards: readonly ReviewCard[], now: Date): ReviewCard[] {
  return cards.filter((c) => c.dueAt <= now.getTime()).sort((a, b) => a.dueAt - b.dueAt)
}
