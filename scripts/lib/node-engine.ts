import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { createEngine, type Engine } from '../../src/services/engine/client'

const ENGINE = 'public/engine/stockfish-19-lite-single.js'

/** O mesmo Stockfish do site, rodando no Node para conferir as aulas. */
export function openNodeEngine(): Engine {
  const child = spawn(process.execPath, [ENGINE], { stdio: ['pipe', 'pipe', 'inherit'] })
  const lines = createInterface({ input: child.stdout })
  return createEngine(
    {
      send: (command) => void child.stdin.write(`${command}\n`),
      listen: (onLine) => void lines.on('line', onLine),
      close: () => void child.kill(),
    },
    120_000,
  )
}
