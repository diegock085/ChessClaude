import type { Metadata } from 'next'
import { WithAppData } from '@/state/app-context'
import { OwnGamesScreen } from './own-games-screen'

export const metadata: Metadata = { title: 'Minhas partidas' }

export default function Page() {
  return (
    <WithAppData>
      <OwnGamesScreen />
    </WithAppData>
  )
}
