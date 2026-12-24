export const DURATIONS = [3, 5] as const
export type Minutes = (typeof DURATIONS)[number]
export const MAX_MISTAKES = 3

export type RunEnd = 'tempo' | 'erros'

export interface Run {
  minutes: Minutes
  startedAt: number
  score: number
  mistakes: number
  end: RunEnd | null
}

/** Rodada terminada, como fica salva. */
export interface TimedRun {
  at: number
  minutes: Minutes
  score: number
  mistakes: number
  end: RunEnd
}

const FIRST_OFFSET = 400
const STEP = 35
const EASIEST = 600
const HARDEST = 1850

export const startRun = (minutes: Minutes, now: number): Run => ({ minutes, startedAt: now, score: 0, mistakes: 0, end: null })

/** Milissegundos que restam. Vem da hora, não de batidas: a aba parada não ganha tempo. */
export function remaining(run: Run, now: number): number {
  const total = run.minutes * 60_000
  return Math.min(total, Math.max(0, total - (now - run.startedAt)))
}

/** Encerra a rodada se o tempo acabou. */
export function expire(run: Run, now: number): Run {
  return run.end === null && remaining(run, now) === 0 ? { ...run, end: 'tempo' } : run
}

export function answer(run: Run, correct: boolean, now: number): Run {
  const current = expire(run, now)
  if (current.end !== null) return current
  if (correct) return { ...current, score: current.score + 1 }
  const mistakes = current.mistakes + 1
  return { ...current, mistakes, end: mistakes >= MAX_MISTAKES ? 'erros' : null }
}

/** Dificuldade do próximo problema: começa bem abaixo do rating e sobe a cada um. */
export function targetAt(rating: number, played: number): number {
  return Math.min(HARDEST, Math.max(EASIEST, rating - FIRST_OFFSET) + played * STEP)
}

export function best(runs: readonly TimedRun[], minutes: Minutes): number | null {
  const scores = runs.filter((r) => r.minutes === minutes).map((r) => r.score)
  return scores.length > 0 ? Math.max(...scores) : null
}

export const isRecord = (previous: readonly TimedRun[], minutes: Minutes, score: number): boolean =>
  score > (best(previous, minutes) ?? 0)

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
