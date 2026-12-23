import type { Lesson } from '@/core/lesson/types'
import { italiana } from './italiana'
import { oposicao } from './oposicao'
import { pecasPenduradas } from './pecas-penduradas'

export const LESSONS: Lesson[] = [pecasPenduradas, oposicao, italiana]
