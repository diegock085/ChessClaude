import type { Metadata } from 'next'
import { WithAppData } from '@/state/app-context'
import { DailyTrainer } from './daily-trainer'

export const metadata: Metadata = { title: 'Treino do dia' }

export default function Page() {
  return (
    <WithAppData>
      <DailyTrainer />
    </WithAppData>
  )
}
