'use client'

import Link from 'next/link'
import { untried } from '@/core/mining/queue'
import { sanToPt } from '@/core/notation/pt'
import type { Puzzle } from '@/core/puzzle/types'
import { ERROR_TEXT } from '@/services/chesscom/client'
import { useAppData } from '@/state/app-context'
import { useMining } from './use-mining'

const BATCH = 10
const MAX_LISTED = 20
const dateText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function OwnGamesScreen() {
  const { ownPuzzles, attempts } = useAppData()
  const fresh = untried(ownPuzzles, attempts)
  const tried = new Set(attempts.map((a) => a.puzzleId))
  const recent = [...ownPuzzles].sort((a, b) => (b.game?.at ?? 0) - (a.game?.at ?? 0))
  return (
    <div className="px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Minhas partidas</h1>
      <p className="mt-3 max-w-prose text-xl">
        O Stockfish procura nas suas partidas rapid e blitz os erros graves em que só um lance era bom. Cada um vira um problema.
      </p>
      {fresh.length > 0 && (
        <Link className="botao botao-principal mt-5" href="/problemas/treino?modo=partidas">
          Resolver {plural(fresh.length, 'erro novo', 'erros novos')}
        </Link>
      )}
      <Analysis primary={fresh.length === 0} />
      {recent.length > 0 && (
        <section className="mt-12 max-w-2xl">
          <h2 className="text-3xl">Erros encontrados: {ownPuzzles.length}</h2>
          <p className="mt-1 text-osso-fosco">Depois da primeira tentativa, cada um volta na revisão, mesmo que você acerte.</p>
          <ul className="mt-3">
            {recent.slice(0, MAX_LISTED).map((p) => <FoundRow key={p.id} puzzle={p} tried={tried.has(p.id)} />)}
          </ul>
          {recent.length > MAX_LISTED && <p className="mt-3 text-osso-fosco">Aparecem aqui os {MAX_LISTED} mais recentes.</p>}
        </section>
      )}
      <p className="mt-8"><Link className="elo" href="/problemas">Voltar aos problemas</Link></p>
    </div>
  )
}

function FoundRow({ puzzle: { id, game }, tried }: { puzzle: Puzzle; tried: boolean }) {
  if (!game) return null
  return (
    <li className="border-b border-feltro-linha">
      <Link href={`/problemas/treino?modo=partidas&id=${encodeURIComponent(id)}`} className="group flex justify-between gap-4 py-3">
        <span className="font-bold group-hover:text-buxo">Você jogou {sanToPt(game.played)}</span>
        <span className="text-right text-osso-fosco">{tried ? 'já tentado, ' : ''}{dateText(game.at)}</span>
      </Link>
    </li>
  )
}

function Analysis({ primary }: { primary: boolean }) {
  const { games, gamesError, pending, status, start, pause } = useMining()
  const main = primary ? 'botao-principal' : 'botao-discreto'

  if (status.kind === 'analisando') {
    const { progress, total, pausing } = status
    return (
      <section className="mt-8 max-w-xl" aria-label="Análise">
        <p role="status" className="text-xl">
          {pausing ? 'Pausando…' : `Analisando a partida ${Math.min(progress.done + 1, total)} de ${total}.`}
          {progress.found > 0 && ` ${plural(progress.found, 'erro encontrado', 'erros encontrados')}.`}
        </p>
        <progress className="passos mt-3 block w-full" max={total} value={progress.done} aria-label="Andamento da análise" />
        <p className="mt-3 text-osso-fosco">Deixe esta página aberta. Sair dela pausa a análise, e o que já foi feito fica salvo.</p>
        <button type="button" className="botao botao-discreto mt-4" disabled={pausing} onClick={pause}>Pausar</button>
      </section>
    )
  }
  return (
    <section className="mt-8 max-w-xl" aria-label="Análise">
      {status.kind === 'falhou' && <p role="alert" className="mb-3 text-erro">O Stockfish parou de responder. As partidas já analisadas estão salvas. Tente de novo.</p>}
      {status.kind === 'terminou' && (
        <p role="status" className="mb-3 text-certo">
          {status.end === 'pausa' ? 'Análise pausada. ' : 'Análise terminada. '}
          {plural(status.progress.done, 'partida analisada', 'partidas analisadas')}, {plural(status.progress.found, 'erro encontrado', 'erros encontrados')}.
        </p>
      )}
      {gamesError && (
        <p role="alert" className="mb-3 text-osso-fosco">
          {gamesError === 'leitura' ? 'Não foi possível ler as partidas salvas. Recarregue a página.' : ERROR_TEXT[gamesError]}
        </p>
      )}
      {!games && !gamesError && <p role="status" className="text-osso-fosco">Buscando suas partidas…</p>}
      {games && games.length > 0 && (
        <>
          <p>{pending === 0 ? 'Todas as partidas foram analisadas. As próximas aparecem aqui.' : `${plural(pending, 'partida por analisar', 'partidas por analisar')}, de ${games.length}.`}</p>
          {pending > 0 && (
            <>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className={`botao ${main}`} onClick={() => start(BATCH)}>
                  Analisar {pending > BATCH ? `as ${BATCH} mais recentes` : 'agora'}
                </button>
                {pending > BATCH && <button type="button" className="botao botao-discreto" onClick={() => start(pending)}>Analisar todas</button>}
              </div>
              <p className="mt-3 text-osso-fosco">No computador, cada partida leva de 5 a 10 segundos. No celular demora mais e gasta bateria.</p>
            </>
          )}
        </>
      )}
      {games?.length === 0 && !gamesError && <p>Nenhuma partida rapid ou blitz encontrada para o usuário em Ajustes.</p>}
    </section>
  )
}
