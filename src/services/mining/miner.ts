import { mineGame } from '@/core/mining/mine'
import type { Puzzle } from '@/core/puzzle/types'
import type { Game } from '@/core/stats/games'
import type { Engine } from '../engine/client'

interface Deps {
  openEngine: () => Engine
  /** Grava a partida como analisada, junto com os problemas encontrados. */
  save: (gameId: string, puzzles: Puzzle[]) => Promise<void>
}

export interface MiningProgress {
  done: number
  found: number
}

const TRIES = 2

/** Analisa partidas uma a uma. Cada partida é salva ao terminar, então pausar nunca perde trabalho pronto. */
export function createMiner({ openEngine, save }: Deps) {
  let paused = false

  async function run(games: readonly Game[], limit: number, onProgress: (p: MiningProgress) => void): Promise<'fim' | 'pausa'> {
    paused = false
    const batch = [...games].sort((a, b) => b.at - a.at).slice(0, limit)
    let engine = openEngine()
    let found = 0

    async function mine(game: Game): Promise<Puzzle[] | null> {
      for (let attempt = 1; ; attempt++) {
        try {
          return await mineGame(game, engine.analyse, () => paused)
        } catch (cause) {
          // O celular pode suspender o motor em segundo plano: vale reabrir uma vez.
          if (attempt === TRIES) throw cause
          engine.close()
          engine = openEngine()
        }
      }
    }

    try {
      for (const [index, game] of batch.entries()) {
        const puzzles = paused ? null : await mine(game)
        if (puzzles === null) return 'pausa'
        await save(game.id, puzzles)
        found += puzzles.length
        onProgress({ done: index + 1, found })
      }
      return 'fim'
    } finally {
      engine.close()
    }
  }

  return { run, pause: () => { paused = true } }
}

export type Miner = ReturnType<typeof createMiner>
