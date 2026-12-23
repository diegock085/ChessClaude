import { createEngine, type Engine } from './client'

const ENGINE_URL = '/engine/stockfish-19-lite-single.js'

/** Abre o Stockfish num Worker, fora da linha principal da tela. */
export function openBrowserEngine(): Engine {
  const worker = new Worker(ENGINE_URL)
  return createEngine({
    send: (command) => worker.postMessage(command),
    listen: (onLine, onError) => {
      worker.onerror = (e) => onError(new Error(`O Stockfish falhou: ${e.message || 'arquivo indisponível'}`))
      worker.onmessage = (e: MessageEvent<unknown>) => onLine(String(e.data))
    },
    close: () => worker.terminate(),
  })
}
