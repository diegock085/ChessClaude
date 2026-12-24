import type { Metadata } from 'next'
import { WithAppData } from '@/state/app-context'
import { TimedScreen } from './timed-screen'

export const metadata: Metadata = { title: 'Contra o relógio' }

export default function Page() {
  return (
    <WithAppData>
      <TimedScreen />
    </WithAppData>
  )
}
