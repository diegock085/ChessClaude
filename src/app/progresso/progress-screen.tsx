'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { defaultPieces } from 'react-chessboard'
import { DayBoard } from '@/components/progress/day-board'
import { DATA_COLOR, LineChart } from '@/components/progress/line-chart'
import { useNow } from '@/components/ui/use-now'
import { streak } from '@/core/daily/streak'
import type { Lesson } from '@/core/lesson/types'
import { CALIBRATION_RD } from '@/core/puzzle/select'
import { themeName } from '@/core/puzzle/theme-list'
import { type Achievement, achievements } from '@/core/stats/achievements'
import { localDay } from '@/core/stats/day'
import { levelOf } from '@/core/stats/level'
import { puzzleHistory, weakThemes } from '@/core/stats/themes'
import { useAppData } from '@/state/app-context'
import { ChessComSection } from './chesscom-section'

type LessonArea = Pick<Lesson, 'id' | 'area'>

export function ProgressScreen({ lessons }: { lessons: LessonArea[] }) {
  return (
    <div className="px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Progresso</h1>
      <div className="mt-8 grid gap-x-16 gap-y-12 md:grid-cols-2">
        <StreakSection />
        <LevelSection />
        <ChessComSection />
        <ThemesSection />
        <AchievementsSection lessons={lessons} />
      </div>
    </div>
  )
}

function useStreak() {
  const { sessions } = useAppData()
  const today = localDay(useNow())
  const completed = sessions.filter((s) => s.completedAt !== null).map((s) => s.day)
  const { current, longest } = streak(completed, today)
  return { completed, today, current, longest }
}

function StreakSection() {
  const { completed, today, current, longest } = useStreak()
  return (
    <section>
      <h2 className="text-3xl">{current === 0 ? 'Sem sequência agora' : current === 1 ? '1 dia de sequência' : `${current} dias seguidos`}</h2>
      <p className="mt-1 mb-4 text-osso-fosco">
        {longest > current ? `Sua maior sequência foi de ${longest} ${longest === 1 ? 'dia' : 'dias'}.` : 'Cada peão é um treino do dia completo.'}
      </p>
      <DayBoard completed={completed} today={today} weeks={4} />
    </section>
  )
}

function LevelSection() {
  const { attempts, rating } = useAppData()
  const level = levelOf(rating.rating)
  const history = useMemo(() => puzzleHistory(attempts), [attempts])
  return (
    <section>
      <div className="flex items-center gap-4">
        <div className="size-16 shrink-0 bg-buxo" aria-hidden="true">{defaultPieces[level.piece]?.()}</div>
        <div>
          <h2 className="text-3xl">Nível {level.name}</h2>
          <p className="text-osso-fosco">
            {level.next ? `Faltam ${level.next.missing} pontos para ${level.next.name}.` : 'É o nível mais alto.'}
          </p>
        </div>
      </div>
      <p className="mt-3 mb-4">
        Rating de problemas: <strong>{Math.round(rating.rating)}</strong>
        {rating.rd > CALIBRATION_RD && <span className="text-osso-fosco"> (ainda calibrando)</span>}
      </p>
      {history.length > 1
        ? <LineChart points={history} label="Rating de problemas" />
        : <p className="max-w-prose text-osso-fosco">O gráfico aparece depois de dois dias com problemas do seu nível.</p>}
    </section>
  )
}

const MAX_THEMES = 8

function ThemesSection() {
  const { attempts } = useAppData()
  const themes = useMemo(() => weakThemes(attempts.filter((a) => a.mode !== 'relogio')).slice(0, MAX_THEMES), [attempts])
  return (
    <section className="md:col-span-2">
      <h2 className="text-3xl">Onde você mais erra</h2>
      {themes.length === 0 ? (
        <p className="mt-2 max-w-prose text-osso-fosco">Os temas aparecem aqui depois de 5 problemas de cada um.</p>
      ) : (
        <>
          <p className="mt-1 mb-3 text-osso-fosco">Acertos por tema, do pior para o melhor. Toque para treinar.</p>
          <ul className="grid gap-x-16 md:grid-cols-2">
            {themes.map((t) => (
              <li key={t.id}>
                <Link href={`/problemas/treino?tema=${t.id}`} className="group block py-2">
                  <span className="flex justify-between gap-3">
                    <span className="font-bold group-hover:text-buxo">{themeName(t.id)}</span>
                    <span><strong>{Math.round(t.rate * 100)}%</strong> <span className="text-osso-fosco">de {t.attempts}</span></span>
                  </span>
                  <span className="mt-1 block h-3 bg-feltro-fundo">
                    <span className="block h-full rounded-r group-hover:brightness-115" style={{ width: `${t.rate * 100}%`, background: DATA_COLOR }} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function AchievementsSection({ lessons }: { lessons: LessonArea[] }) {
  const { attempts, lessons: progress } = useAppData()
  const { completed, longest } = useStreak()
  const done = new Set(progress.filter((l) => l.completedAt !== null).map((l) => l.id))
  const endgames = lessons.filter((l) => l.area === 'finais')
  const list = achievements({
    completedDays: completed.length,
    longestStreak: longest,
    solved: attempts.filter((a) => a.correct).length,
    reviewed: attempts.filter((a) => a.mode === 'revisao' && a.correct && !a.hint).length,
    lessonsDone: lessons.filter((l) => done.has(l.id)).length,
    lessonsTotal: lessons.length,
    endgamesDone: endgames.filter((l) => done.has(l.id)).length,
    endgamesTotal: endgames.length,
  })
  return (
    <section className="md:col-span-2">
      <h2 className="text-3xl">Conquistas</h2>
      <ul className="mt-3 grid gap-x-16 sm:grid-cols-2">
        {list.map((a) => <AchievementRow key={a.id} item={a} />)}
      </ul>
    </section>
  )
}

function AchievementRow({ item }: { item: Achievement }) {
  return (
    <li className="flex items-center gap-4 border-b border-feltro-linha py-3">
      <span className={`size-11 shrink-0 ${item.earned ? 'bg-buxo' : 'bg-feltro-claro opacity-60'}`} aria-hidden="true">
        {defaultPieces[item.earned ? 'wQ' : 'bP']?.()}
      </span>
      <span className="flex-1 leading-snug">
        <span className="block font-bold">{item.name}</span>
        <span className="text-osso-fosco">{item.how}</span>
      </span>
      <span className={item.earned ? 'text-certo' : 'text-osso-fosco'}>{item.earned ? 'Conquistada' : `${item.value} de ${item.goal}`}</span>
    </li>
  )
}
