import type { Metadata } from 'next'
import { LESSON_INFOS } from '@/content/lessons/info'
import { WithAppData } from '@/state/app-context'
import { ProgressScreen } from './progress-screen'

export const metadata: Metadata = { title: 'Progresso' }

export default function Page() {
  return (
    <WithAppData>
      <ProgressScreen lessons={LESSON_INFOS.map(({ id, area }) => ({ id, area }))} />
    </WithAppData>
  )
}
