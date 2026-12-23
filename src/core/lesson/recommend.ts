import type { Area, Lesson } from './types'

/** Meio-jogo e finais primeiro: são os pontos fracos declarados. */
const PRIORITY: Record<Area, number> = { 'meio-jogo': 0, finais: 1, aberturas: 2 }

function distance([min, max]: Lesson['range'], rapid: number): number {
  return Math.max(0, min - rapid, rapid - max)
}

type LessonInfo = Pick<Lesson, 'id' | 'area' | 'range'>

/** Retoma a aula em andamento ou sugere a mais adequada ao rapid. */
export function recommend<T extends LessonInfo>(
  lessons: readonly T[],
  progress: ReadonlyMap<string, { completed: boolean }>,
  rapid: number,
): T | null {
  const open = lessons.filter((l) => !progress.get(l.id)?.completed)
  const started = open.find((l) => progress.has(l.id))
  if (started) return started
  const order = (l: T) => distance(l.range, rapid) * 10 + PRIORITY[l.area]
  return [...open].sort((a, b) => order(a) - order(b))[0] ?? null
}
