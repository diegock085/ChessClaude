import { Chess } from 'chess.js'
import type { Goal, Side, Verdict } from './types'

const RANK: Record<Verdict, number> = { loss: 0, draw: 1, win: 2 }

export const flipVerdict = (v: Verdict): Verdict => (v === 'win' ? 'loss' : v === 'loss' ? 'win' : 'draw')

const DECISIVE_CP = 250

/** Aproxima o resultado pela avaliação do motor, quando não há tablebase. */
export function verdictFromCp(cp: number): Verdict {
  if (cp >= DECISIVE_CP) return 'win'
  return cp <= -DECISIVE_CP ? 'loss' : 'draw'
}

const wantsWin = (goal: Goal) => goal === 'win' || goal === 'keep'

/** Compara o resultado teórico antes e depois do lance do aluno. */
export function judge(goal: Goal, before: Verdict, after: Verdict): 'ok' | 'slip' {
  const needed = wantsWin(goal) ? RANK.win : RANK.draw
  return RANK[before] >= needed && RANK[after] < needed ? 'slip' : 'ok'
}

interface OutcomeInput {
  goal: Goal
  side: Side
  fen: string
  /** Lances já feitos pelo aluno. */
  moves: number
  movesGoal: number
  /** Resultado teórico para o aluno. */
  verdict: Verdict
  /** O aluno acabou de promover. */
  promoted: boolean
  /** A posição apareceu três vezes. O FEN sozinho não informa isso. */
  repeated?: boolean
}

export interface Outcome {
  success: boolean
  text: string
}

const FINAL_TEXT: Record<Exclude<Goal, 'win'>, [reached: string, missed: string]> = {
  draw: ['A defesa resistiu: empate garantido.', 'A posição já está perdida.'],
  keep: ['Você manteve a vantagem até o fim.', 'A vantagem escapou no caminho.'],
  play: ['Você saiu da abertura com uma posição jogável.', 'Você saiu da abertura com a posição perdida.'],
}

/** Decide se o treino acabou. */
export function outcome(o: OutcomeInput): Outcome | null {
  const chess = new Chess(o.fen)
  if (chess.isCheckmate()) {
    const loser: Side = chess.turn() === 'w' ? 'white' : 'black'
    return loser === o.side ? { success: false, text: 'Você levou mate.' } : { success: true, text: 'Xeque-mate.' }
  }
  if (chess.isDraw() || o.repeated) {
    const reason = chess.isStalemate() ? 'Rei afogado' : o.repeated ? 'Posição repetida três vezes' : 'Ninguém tem mais como vencer'
    return { success: !wantsWin(o.goal), text: `${reason}: empate.` }
  }
  if (o.goal === 'win') {
    return o.promoted && o.verdict === 'win'
      ? { success: true, text: 'Promoção segura. Daqui em diante, a vitória é técnica.' }
      : null
  }
  if (o.moves < o.movesGoal) return null
  const success = RANK[o.verdict] >= (o.goal === 'keep' ? RANK.win : RANK.draw)
  return { success, text: FINAL_TEXT[o.goal][success ? 0 : 1] }
}
