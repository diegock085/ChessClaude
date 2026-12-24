'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Game } from '@/core/stats/games'
import type { ChessComError } from '@/services/chesscom/client'
import { openBrowserEngine } from '@/services/engine/browser'
import { createMiner, type MiningProgress } from '@/services/mining/miner'
import { saveAnalysedGame } from '@/services/storage/repo'
import { useAppData } from '@/state/app-context'

export type MiningStatus =
  | { kind: 'parado' }
  | { kind: 'analisando'; total: number; progress: MiningProgress; pausing: boolean }
  | { kind: 'terminou'; end: 'fim' | 'pausa'; progress: MiningProgress }
  | { kind: 'falhou' }

const NOTHING: MiningProgress = { done: 0, found: 0 }

/** Mantém a tela acesa durante a análise. Onde não há suporte, segue sem isso. */
async function keepAwake(): Promise<() => void> {
  try {
    const lock = await navigator.wakeLock.request('screen')
    return () => void lock.release()
  } catch {
    return () => {}
  }
}

export function useMining() {
  const { db, analysedGames, refresh, fetchGames } = useAppData()
  const [games, setGames] = useState<Game[] | null>(null)
  const [gamesError, setGamesError] = useState<ChessComError | 'leitura' | null>(null)
  const [status, setStatus] = useState<MiningStatus>({ kind: 'parado' })
  const [miner] = useState(() => createMiner({
    openEngine: openBrowserEngine,
    save: async (id, puzzles) => {
      await saveAnalysedGame(db, id, puzzles, new Date())
      await refresh()
    },
  }))
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    fetchGames()
      .then((r) => {
        if (!mounted.current) return
        setGames(r.games)
        setGamesError(r.error)
      })
      .catch((cause: unknown) => {
        console.error('Falha ao ler as partidas', cause)
        if (mounted.current) setGamesError('leitura')
      })
    // Sair da página pausa: o que já foi analisado está salvo.
    return () => {
      mounted.current = false
      miner.pause()
    }
  }, [fetchGames, miner])

  const pending = useMemo(() => {
    const done = new Set(analysedGames)
    return games?.filter((g) => !done.has(g.id)) ?? []
  }, [games, analysedGames])

  const start = useCallback(async (limit: number) => {
    let progress = NOTHING
    const total = Math.min(limit, pending.length)
    const update = (pausing: boolean) => mounted.current && setStatus({ kind: 'analisando', total, progress, pausing })
    update(false)
    const release = await keepAwake()
    try {
      const end = await miner.run(pending, limit, (p) => {
        progress = p
        update(false)
      })
      if (mounted.current) setStatus({ kind: 'terminou', end, progress })
    } catch (cause) {
      console.error('Falha na análise das partidas', cause)
      if (mounted.current) setStatus({ kind: 'falhou' })
    } finally {
      release()
    }
  }, [miner, pending])

  const pause = useCallback(() => {
    miner.pause()
    setStatus((s) => (s.kind === 'analisando' ? { ...s, pausing: true } : s))
  }, [miner])

  return { games, gamesError, pending: pending.length, status, start, pause }
}
