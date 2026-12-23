import { describe, expect, it } from 'vitest'
import { LESSONS } from '@/content/lessons'
import { checkLesson } from '@/core/lesson/check'
import type { Lesson, LessonStep } from '@/core/lesson/types'

const lessonOf = (step: LessonStep): Lesson => ({ id: 'x', area: 'finais', title: 't', summary: 's', minutes: 1, range: [0, 1], steps: [step] })
const base = { title: 't', text: ['a'], side: 'white' as const }

describe('conteúdo das aulas', () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))('%s só tem lances e posições legais', (_, lesson) => {
    expect(checkLesson(lesson)).toEqual([])
  })
  it('não repete identificadores', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
  })
})

describe('checkLesson encontra erros', () => {
  it.each<[string, LessonStep, RegExp]>([
    ['linha ilegal', { ...base, kind: 'explain', line: 'e4 e4' }, /Invalid move/],
    ['texto com lance impossível', { ...base, kind: 'explain', text: ['{Qh7#}'] }, /impossível/],
    ['seta do nada', { ...base, kind: 'explain', arrows: ['e4e5'] }, /seta/],
    ['tema inventado', { ...base, kind: 'puzzles', theme: 'nada', count: 1 }, /tema/],
    ['alternativa ilegal', { ...base, kind: 'play', moves: [{ san: 'e4', goal: 'g', mistakes: { Qh5: 'x' } }] }, /ilegal/],
    ['fim no lance do adversário', { ...base, kind: 'play', moves: [{ san: 'e4', goal: 'g' }, { san: 'e5' }] }, /último/],
    ['sem objetivo', { ...base, kind: 'play', moves: [{ san: 'e4' }] }, /sem objetivo/],
  ])('%s', (_, step, message) => {
    expect(checkLesson(lessonOf(step)).join()).toMatch(message)
  })
  it('aceita ameaça citada fora da vez', () => {
    expect(checkLesson(lessonOf({ ...base, kind: 'explain', side: 'black', line: 'e4 e5 Qh5 Nc6 Bc4', text: ['{Qxf7#}'] }))).toEqual([])
  })
})
