import { lessonThemes } from '@/core/lesson/recommend'
import type { Lesson } from '@/core/lesson/types'
import { LESSONS } from '.'

export type LessonInfo = Omit<Lesson, 'steps'> & { total: number; themes: string[] }

/** Dados de lista, sem os passos: as telas que só listam aulas não precisam carregá-los. */
export const LESSON_INFOS: LessonInfo[] = LESSONS.map(({ steps, ...info }) => ({
  ...info, total: steps.length, themes: lessonThemes({ steps }),
}))
