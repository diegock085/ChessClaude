'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'
import { ERROR_TEXT } from '@/services/chesscom/client'
import { useAppData } from '@/state/app-context'

const WEEK = 7 * 86_400_000
const subscribe = () => () => {}

/** No iPhone, o app instalado tem dados separados do Safari: instalar vem antes de treinar. */
function needsInstall(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  return ios && !window.matchMedia('(display-mode: standalone)').matches
}

export function Notices({ now }: { now: Date }) {
  const { attempts, settings, rapid } = useAppData()
  const install = useSyncExternalStore(subscribe, needsInstall, () => false)
  const first = attempts[0]?.at
  const reference = settings.lastBackupAt ?? first
  const backupLate = reference !== undefined && now.getTime() - reference > WEEK
  const apiFailed = rapid.error !== null && settings.manualRapid === null
  if (!install && !backupLate && !apiFailed) return null
  return (
    <div className="mt-8 max-w-prose space-y-4 border-l-4 border-buxo pl-4">
      {install && (
        <p>
          <strong>Instale antes de treinar.</strong> No Safari, toque em Compartilhar e em Adicionar à Tela de Início.
          Fora do app instalado, o iPhone pode apagar seu progresso.
        </p>
      )}
      {backupLate && (
        <p>
          Faz mais de uma semana sem backup. <Link className="elo" href="/ajustes">Exportar em Ajustes</Link>
        </p>
      )}
      {apiFailed && rapid.error && <p>{ERROR_TEXT[rapid.error]}</p>}
    </div>
  )
}
