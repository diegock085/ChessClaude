const DAY = 86_400_000
// Em UTC todo dia tem 24 horas, então o horário de verão não atrapalha a conta.
const toIndex = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY)

export function addDays(day: string, amount: number): string {
  return new Date((toIndex(day) + amount) * DAY).toISOString().slice(0, 10)
}

export interface Streak {
  current: number
  longest: number
  /** O treino de hoje já foi feito. */
  today: boolean
}

/** Dias seguidos com treino completo. O dia de hoje só quebra a sequência quando acaba. */
export function streak(completedDays: readonly string[], today: string): Streak {
  const days = [...new Set(completedDays.map(toIndex))].sort((a, b) => a - b)
  let run = 0
  let longest = 0
  days.forEach((day, i) => {
    run = day - 1 === days[i - 1] ? run + 1 : 1
    longest = Math.max(longest, run)
  })
  const last = days.at(-1)
  // Um último dia "no futuro" acontece ao viajar para um fuso mais atrasado.
  const alive = last !== undefined && toIndex(today) - last <= 1
  return { current: alive ? run : 0, longest, today: days.includes(toIndex(today)) }
}
