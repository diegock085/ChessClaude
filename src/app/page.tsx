import { LESSON_INFOS } from '@/content/lessons/info'
import { WithAppData } from '@/state/app-context'
import { Home } from './home'

export default function Page() {
  return (
    <WithAppData>
      <Home lessons={LESSON_INFOS} />
    </WithAppData>
  )
}
