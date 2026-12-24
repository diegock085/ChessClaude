import type { Metadata } from 'next'
import { LESSON_INFOS } from '@/content/lessons/info'
import { WithAppData } from '@/state/app-context'
import { LessonList } from './lesson-list'

export const metadata: Metadata = { title: 'Aulas' }

export default function Page() {
  return (
    <WithAppData>
      <LessonList lessons={LESSON_INFOS} />
    </WithAppData>
  )
}
