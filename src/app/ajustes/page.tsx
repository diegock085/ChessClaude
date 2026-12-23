import type { Metadata } from 'next'
import { WithAppData } from '@/state/app-context'
import { SettingsScreen } from './settings-screen'

export const metadata: Metadata = { title: 'Ajustes' }

export default function Page() {
  return (
    <WithAppData>
      <SettingsScreen />
    </WithAppData>
  )
}
