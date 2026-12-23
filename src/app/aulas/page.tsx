import type { Metadata } from 'next'
import { LESSONS } from '@/content/lessons'
import { WithAppData } from '@/state/app-context'
import { LessonList } from './lesson-list'

export const metadata: Metadata = { title: 'Aulas' }

export default function Page() {
  const lessons = LESSONS.map(({ steps, ...info }) => ({ ...info, total: steps.length }))
  return (
    <WithAppData>
      <LessonList lessons={lessons} />
    </WithAppData>
  )
}
