import { type InfoLine, parseInfo, scoreToCp } from '@/core/engine/uci'

export interface EngineTransport {
  send(command: string): void
  listen(onLine: (line: string) => void, onError: (cause: Error) => void): void
  close(): void
}

export interface EngineLine {
  move: string
  /** Para quem joga. Mates viram valores perto de 10.000. */
  cp: number
  mate: number | null
  pv: string[]
}

export interface Engine {
  analyse(fen: string, options: { nodes: number; lines: number }): Promise<EngineLine[]>
  close(): void
}

const TIMEOUT = 20_000
/** A primeira resposta inclui baixar o motor (1,8 MB), que demora em rede lenta. */
const LOAD_FACTOR = 4

/** Conversa UCI com o Stockfish, uma análise por vez. */
export function createEngine(transport: EngineTransport, timeout = TIMEOUT): Engine {
  let onLine: (line: string) => void = () => {}
  let onError: (cause: Error) => void = () => {}
  let queue: Promise<unknown> = Promise.resolve()
  let ready: Promise<void> | undefined
  let multiPv = 0
  transport.listen((line) => onLine(line.trim()), (cause) => onError(cause))

  function run(
    commands: string[],
    isLast: (line: string) => boolean,
    collect: (line: string) => void = () => {},
    limit = timeout,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('O Stockfish não respondeu')), limit)
      onError = (cause) => {
        clearTimeout(timer)
        reject(cause)
      }
      onLine = (line) => {
        collect(line)
        if (!isLast(line)) return
        clearTimeout(timer)
        resolve()
      }
      for (const command of commands) transport.send(command)
    })
  }

  async function search(fen: string, nodes: number, lines: number): Promise<EngineLine[]> {
    ready ??= run(['uci'], (l) => l === 'uciok', undefined, timeout * LOAD_FACTOR)
    await ready
    if (multiPv !== lines) {
      await run([`setoption name MultiPV value ${lines}`, 'isready'], (l) => l === 'readyok')
      multiPv = lines
    }
    const found = new Map<number, InfoLine>()
    await run([`position fen ${fen}`, `go nodes ${nodes}`], (l) => l.startsWith('bestmove'), (l) => {
      const info = parseInfo(l)
      if (info) found.set(info.rank, info)
    })
    return [...found.values()]
      .sort((a, b) => a.rank - b.rank)
      .map((i) => ({ move: i.pv[0] ?? '', cp: scoreToCp(i), mate: i.mate, pv: i.pv }))
  }

  return {
    analyse(fen, { nodes, lines }) {
      const task = queue.then(() => search(fen, nodes, lines))
      queue = task.catch(() => undefined)
      return task
    },
    close: () => transport.close(),
  }
}
