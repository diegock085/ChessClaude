import type { Metadata } from 'next'
import { WithAppData } from '@/state/app-context'
import { PuzzleHub } from './puzzle-hub'

export const metadata: Metadata = { title: 'Problemas' }

export default function Page() {
  return (
    <WithAppData>
      <PuzzleHub />
    </WithAppData>
  )
}
