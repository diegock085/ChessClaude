'use client'

import { useEffect, useMemo, useState } from 'react'
import { LineChart } from '@/components/progress/line-chart'
import { type Color, openingStats, ratingHistory, type TimeClass } from '@/core/stats/games'
import { ERROR_TEXT, type GamesResult } from '@/services/chesscom/client'
import { useAppData } from '@/state/app-context'

const CLASSES: { id: TimeClass; name: string }[] = [{ id: 'rapid', name: 'Rapid' }, { id: 'blitz', name: 'Blitz' }]
const SIDES: { id: Color; name: string }[] = [{ id: 'white', name: 'De brancas' }, { id: 'black', name: 'De pretas' }]

export function ChessComSection() {
  const { fetchGames } = useAppData()
  const [result, setResult] = useState<GamesResult | null>(null)
  const [failed, setFailed] = useState(false)
  const [timeClass, setTimeClass] = useState<TimeClass>('rapid')

  useEffect(() => {
    let active = true
    fetchGames()
      .then((r) => active && setResult(r))
      .catch((cause: unknown) => {
        console.error('Falha ao ler as partidas', cause)
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [fetchGames])

  return (
    <section className="md:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl">Suas partidas no chess.com</h2>
        <div role="group" aria-label="Ritmo das partidas" className="flex gap-2">
          {CLASSES.map((c) => (
            <button
              key={c.id} type="button" aria-pressed={timeClass === c.id} onClick={() => setTimeClass(c.id)}
              className="botao botao-discreto aria-pressed:bg-feltro-claro"
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
      {!result && !failed && <p role="status" className="mt-4 text-osso-fosco">Buscando suas partidas. Na primeira vez, leva alguns segundos.</p>}
      {failed && <p role="alert" className="mt-4 text-erro">Não foi possível ler as partidas salvas. Recarregue a página.</p>}
      {result?.error && (
        <p className="mt-4 max-w-prose text-osso-fosco">
          {ERROR_TEXT[result.error]}{result.games.length > 0 && ' Os dados abaixo podem estar incompletos.'}
        </p>
      )}
      {result && <Games result={result} timeClass={timeClass} />}
    </section>
  )
}

function Games({ result: { games, error }, timeClass }: { result: GamesResult; timeClass: TimeClass }) {
  const history = useMemo(() => ratingHistory(games, timeClass), [games, timeClass])
  if (history.length === 0) {
    return error ? null : <p className="mt-4 text-osso-fosco">Nenhuma partida {timeClass} encontrada.</p>
  }
  const count = games.filter((g) => g.timeClass === timeClass).length
  return (
    <>
      <p className="mt-1 mb-4 text-osso-fosco">
        {count === 1 ? '1 partida' : `${count} partidas`}. Melhor rating ao fim de um dia: {Math.max(...history.map((p) => p.value))}.
      </p>
      <LineChart points={history} label={`Rating ${timeClass} no chess.com`} />
      <div className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
        {SIDES.map((side) => {
          const openings = openingStats(games, timeClass, side.id)
          return openings.length > 0 && (
            <table key={side.id} className="w-full self-start text-left">
              <caption className="pb-2 text-left font-titulo text-2xl">{side.name}</caption>
              <thead className="text-osso-fosco">
                <tr>
                  <th scope="col" className="font-normal">Abertura</th>
                  <th scope="col" className="pl-3 text-right font-normal">Partidas</th>
                  <th scope="col" className="pl-3 text-right font-normal">Pontos</th>
                </tr>
              </thead>
              <tbody>
                {openings.map((o) => (
                  <tr key={o.name} className="border-t border-feltro-linha">
                    <td className="py-1.5">{o.name}</td>
                    <td className="py-1.5 pl-3 text-right lining-nums tabular-nums">{o.games}</td>
                    <td className="py-1.5 pl-3 text-right lining-nums tabular-nums">{Math.round(o.score * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        })}
      </div>
      <p className="mt-3 text-osso-fosco">Pontos: vitória vale 1, e empate vale meio.</p>
    </>
  )
}
