'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { recommend } from '@/core/lesson/recommend'
import type { Area, Lesson } from '@/core/lesson/types'
import { useAppData } from '@/state/app-context'

export type LessonInfo = Omit<Lesson, 'steps'> & { total: number }

const AREAS: { id: Area; title: string }[] = [
  { id: 'meio-jogo', title: 'Meio-jogo' },
  { id: 'finais', title: 'Finais' },
  { id: 'aberturas', title: 'Aberturas' },
]
const DEFAULT_RAPID = 1000

export function LessonList({ lessons }: { lessons: LessonInfo[] }) {
  const { lessons: saved, settings, rapid } = useAppData()
  const progress = useMemo(() => new Map(saved.map((l) => [l.id, { step: l.step, completed: l.completedAt !== null }])), [saved])
  const suggested = recommend(lessons, progress, settings.manualRapid ?? rapid.rapid ?? DEFAULT_RAPID)

  function status(lesson: LessonInfo): string {
    const p = progress.get(lesson.id)
    if (p?.completed) return 'Concluída'
    return p ? `Passo ${p.step + 1} de ${lesson.total}` : `${lesson.minutes} min`
  }

  return (
    <div className="px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Aulas</h1>
      {suggested ? (
        <div className="mt-4">
          <p className="max-w-prose text-xl">
            {progress.has(suggested.id) ? 'Continue de onde parou' : 'Estude agora'}: {suggested.title}.
          </p>
          <Link className="botao botao-principal mt-4" href={`/aulas/${suggested.id}`}>
            {progress.has(suggested.id) ? 'Continuar a aula' : 'Começar a aula'}
          </Link>
        </div>
      ) : (
        <p className="mt-4 max-w-prose text-xl">Você concluiu todas as aulas disponíveis. Dá para rever qualquer uma.</p>
      )}
      {AREAS.map((area) => (
        <section key={area.id} className="mt-10">
          <h2 className="text-3xl">{area.title}</h2>
          <ul className="mt-3 max-w-2xl">
            {lessons.filter((l) => l.area === area.id).map((lesson) => (
              <li key={lesson.id} className="border-b border-feltro-linha">
                <Link href={`/aulas/${lesson.id}`} className="group block py-3">
                  <span className="flex justify-between gap-3">
                    <span className="font-bold group-hover:text-buxo">{lesson.title}</span>
                    <span className={progress.get(lesson.id)?.completed ? 'text-certo' : 'text-osso-fosco'}>{status(lesson)}</span>
                  </span>
                  <span className="block leading-snug text-osso-fosco">{lesson.summary} Para rapid de {lesson.range[0]} a {lesson.range[1]}.</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
