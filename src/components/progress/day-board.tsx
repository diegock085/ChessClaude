import { defaultPieces } from 'react-chessboard'
import { addDays } from '@/core/daily/streak'

const parse = (day: string) => new Date(`${day}T12:00:00Z`)
const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
const longDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Dias como casas de tabuleiro, terminando hoje. Cada treino completo põe um peão na casa. */
export function DayBoard({ completed, today, weeks }: { completed: readonly string[]; today: string; weeks: number }) {
  const total = weeks * 7
  const days = Array.from({ length: total }, (_, i) => addDays(today, i - total + 1))
  const done = new Set(completed)
  const count = days.filter((d) => done.has(d)).length
  return (
    <div className="max-w-sm" role="img" aria-label={`${count} ${count === 1 ? 'treino completo' : 'treinos completos'} nos últimos ${total} dias`}>
      <div className="grid grid-cols-7">
        {days.map((day, i) => {
          // Com sete colunas, a alternância simples já desencontra as fileiras.
          const dark = i % 2 === 1
          return (
            <div
              key={day}
              title={`${longDate.format(parse(day))}: ${done.has(day) ? 'treino completo' : 'sem treino completo'}`}
              className={`aspect-square ${dark ? 'bg-jacaranda' : 'bg-buxo'} ${day === today ? 'outline-3 -outline-offset-3 outline-osso' : ''}`}
            >
              {done.has(day) && defaultPieces.wP?.()}
            </div>
          )
        })}
      </div>
      <div className="mt-1 grid grid-cols-7 text-center text-base text-osso-fosco">
        {days.slice(-7).map((day) => <span key={day}>{weekday.format(parse(day)).replace('.', '')}</span>)}
      </div>
    </div>
  )
}
