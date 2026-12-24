import type { Area, Lesson } from './types'

/** Meio-jogo e finais primeiro: são os pontos fracos declarados. */
const PRIORITY: Record<Area, number> = { 'meio-jogo': 0, finais: 1, aberturas: 2 }
/** Um tema bem fraco passa à frente da ordem das áreas, mas não da faixa de rating. */
const WEAKNESS_WEIGHT = 5

function distance([min, max]: Lesson['range'], rapid: number): number {
  return Math.max(0, min - rapid, rapid - max)
}

type Weakness = ReadonlyMap<string, number>
type LessonInfo = Pick<Lesson, 'id' | 'area' | 'range'> & { themes?: readonly string[] }

/** Temas de problemas treinados dentro da aula. */
export function lessonThemes({ steps }: Pick<Lesson, 'steps'>): string[] {
  return [...new Set(steps.flatMap((s) => (s.kind === 'puzzles' ? [s.theme] : [])))]
}

/** O tema da aula em que o jogador mais erra, ou null se nenhum preocupa. */
export function weakTheme({ themes = [] }: { themes?: readonly string[] }, weakness: Weakness): string | null {
  const weak = themes.filter((t) => weakness.has(t)).sort((a, b) => weakness.get(b)! - weakness.get(a)!)
  return weak[0] ?? null
}

/** Retoma a aula em andamento ou sugere a mais adequada ao rapid e aos temas fracos. */
export function recommend<T extends LessonInfo>(
  lessons: readonly T[],
  progress: ReadonlyMap<string, { completed: boolean }>,
  rapid: number,
  weakness: Weakness = new Map(),
): T | null {
  const open = lessons.filter((l) => !progress.get(l.id)?.completed)
  const started = open.find((l) => progress.has(l.id))
  if (started) return started
  const order = (l: T) => {
    const theme = weakTheme(l, weakness)
    return distance(l.range, rapid) * 10 + PRIORITY[l.area] - (theme ? weakness.get(theme)! * WEAKNESS_WEIGHT : 0)
  }
  return [...open].sort((a, b) => order(a) - order(b))[0] ?? null
}

/** Como `recommend`, mas com tudo concluído devolve a aula vista há mais tempo. */
export function lessonOfTheDay<T extends LessonInfo>(
  lessons: readonly T[],
  progress: ReadonlyMap<string, { completed: boolean; updatedAt: number }>,
  rapid: number,
  weakness: Weakness,
): T | null {
  const seen = (l: T) => progress.get(l.id)?.updatedAt ?? 0
  return recommend(lessons, progress, rapid, weakness) ?? [...lessons].sort((a, b) => seen(a) - seen(b))[0] ?? null
}
