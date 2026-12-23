export interface Score {
  cp: number | null
  mate: number | null
}

export interface InfoLine extends Score {
  depth: number
  rank: number
  pv: string[]
}

const MATE_CP = 10_000

/** Lê uma linha "info" do protocolo UCI. A avaliação é de quem joga. */
export function parseInfo(line: string): InfoLine | null {
  if (!line.startsWith('info ') || /\b(lower|upper)bound\b/.test(line)) return null
  const field = (name: string) => line.match(new RegExp(`\\b${name} (-?\\d+)`))?.[1]
  const cp = field('score cp')
  const mate = field('score mate')
  const pv = line.match(/ pv (.+)$/)?.[1]
  if ((cp === undefined && mate === undefined) || !pv) return null
  return {
    depth: Number(field('depth') ?? 0),
    rank: Number(field('multipv') ?? 1),
    cp: cp === undefined ? null : Number(cp),
    mate: mate === undefined ? null : Number(mate),
    pv: pv.trim().split(' '),
  }
}

/** Junta vantagem e mate numa só escala. */
export function scoreToCp({ cp, mate }: Score): number {
  if (mate === null) return cp ?? 0
  return mate > 0 ? MATE_CP - mate * 10 : -MATE_CP - mate * 10
}
