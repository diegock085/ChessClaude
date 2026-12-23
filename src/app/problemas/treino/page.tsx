import type { Metadata } from 'next'
import { Suspense } from 'react'
import { WithAppData } from '@/state/app-context'
import { Trainer } from './trainer'

export const metadata: Metadata = { title: 'Treino' }

export default function Page() {
  return (
    <Suspense>
      <WithAppData>
        <Trainer />
      </WithAppData>
    </Suspense>
  )
}
