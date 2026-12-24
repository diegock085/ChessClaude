'use client'

import { useMemo } from 'react'
import { themeStats, weaknessMap } from '@/core/stats/themes'
import { useAppData } from './app-context'

const DEFAULT_RAPID = 1000

/** O que a recomendação de aulas precisa saber sobre o jogador. */
export function useStudy() {
  const { attempts, lessons, settings, rapid } = useAppData()
  const progress = useMemo(
    () => new Map(lessons.map((l) => [l.id, { step: l.step, completed: l.completedAt !== null, updatedAt: l.updatedAt }])),
    [lessons],
  )
  const weakness = useMemo(() => weaknessMap(themeStats(attempts.filter((a) => a.mode === 'adaptativo' || a.mode === 'tema'))), [attempts])
  return { progress, weakness, rapid: settings.manualRapid ?? rapid.rapid ?? DEFAULT_RAPID }
}
