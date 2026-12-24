import { localDay } from '../stats/day'

export const BLOCKS = ['revisao', 'problemas', 'aula'] as const
export type Block = (typeof BLOCKS)[number]

export interface DailySession {
  /** Data local em que o treino começou. */
  day: string
  /** Segundos ativos em cada bloco. */
  seconds: Record<Block, number>
  done: Record<Block, boolean>
  updatedAt: number
  completedAt: number | null
}

const REVIEW = 180
const PUZZLES = 420
const LESSON = 300
/** Um treino que atravessa a meia-noite continua o mesmo se a pausa for curta. */
const MIDNIGHT_GRACE = 30 * 60_000

export function newSession(now: Date, day = localDay(now)): DailySession {
  return {
    day,
    seconds: { revisao: 0, problemas: 0, aula: 0 },
    done: { revisao: false, problemas: false, aula: false },
    updatedAt: now.getTime(),
    completedAt: null,
  }
}

/** Duração de cada bloco. O tempo que a revisão não usou vai para os problemas. */
export function targets({ seconds, done }: DailySession): Record<Block, number> {
  const unused = done.revisao ? Math.max(0, REVIEW - seconds.revisao) : 0
  return { revisao: REVIEW, problemas: PUZZLES + unused, aula: LESSON }
}

export function currentBlock({ done }: DailySession): Block | null {
  return BLOCKS.find((block) => !done[block]) ?? null
}

/** Encerra o bloco antes do tempo: fila vazia ou aula concluída. */
export function closeBlock(session: DailySession, block: Block, now: Date): DailySession {
  const done = { ...session.done, [block]: true }
  const complete = BLOCKS.every((b) => done[b])
  return { ...session, done, updatedAt: now.getTime(), completedAt: session.completedAt ?? (complete ? now.getTime() : null) }
}

/** Fecha o bloco se o tempo já passou. Chamado ao fim de cada problema, para não interromper nenhum. */
export function finishItem(session: DailySession, block: Block, now: Date): DailySession {
  return session.seconds[block] >= targets(session)[block] ? closeBlock(session, block, now) : session
}

export function addTime(session: DailySession, block: Block, seconds: number, now: Date): DailySession {
  const next = {
    ...session,
    seconds: { ...session.seconds, [block]: session.seconds[block] + seconds },
    updatedAt: now.getTime(),
  }
  // A aula guarda o passo e pode parar em qualquer ponto.
  return block === 'aula' ? finishItem(next, block, now) : next
}

/** Sessão a mostrar agora: a de hoje, a que atravessou a meia-noite ou uma nova. */
export function activeSession(sessions: readonly DailySession[], now: Date): DailySession {
  const today = localDay(now)
  const crossing = (s: DailySession) => s.completedAt === null && Math.abs(now.getTime() - s.updatedAt) < MIDNIGHT_GRACE
  return sessions.find((s) => s.day === today) ?? sessions.find(crossing) ?? newSession(now)
}
