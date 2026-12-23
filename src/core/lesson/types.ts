import type { Level } from '../engine/human'

export type Side = 'white' | 'black'
export type Area = 'aberturas' | 'meio-jogo' | 'finais'
export type Verdict = 'win' | 'draw' | 'loss'

/** Posição de partida: um FEN (ou a inicial) mais lances em SAN inglês, separados por espaço. */
export interface PositionSource {
  start?: string
  setup?: string
}

/**
 * O que o texto afirma sobre a posição final do passo, sempre do ponto de vista
 * das brancas. O script lessons:verify confere com o Stockfish ou a tablebase.
 */
export type Claim = { cp: [min: number, max: number] } | { result: Verdict }

interface StepBase extends PositionSource {
  title: string
  /** Parágrafos. Lances entre chaves, em SAN inglês, são conferidos e traduzidos: {Nf3}. */
  text: string[]
}

export interface ExplainStep extends StepBase {
  kind: 'explain'
  side: Side
  /** Lances mostrados no tabuleiro a partir da posição. */
  line?: string
  /** Setas, como "c4f7". */
  arrows?: string[]
  marks?: string[]
  claim?: Claim
}

export interface PlayMove {
  san: string
  /** O que o aluno deve procurar. Só nos lances dele. */
  goal?: string
  /** Comentário depois do lance. */
  note?: string
  /** Outros lances bons, com explicação. */
  accept?: Record<string, string>
  /** Erros típicos, com o motivo. */
  mistakes?: Record<string, string>
}

export interface PlayStep extends StepBase {
  kind: 'play'
  side: Side
  moves: PlayMove[]
  claim?: Claim
}

export interface PuzzlesStep {
  kind: 'puzzles'
  title: string
  text: string[]
  theme: string
  count: number
}

/** win: vencer. draw: segurar o empate. keep: manter a vantagem. play: sair da abertura sem perder. */
export type Goal = 'win' | 'draw' | 'keep' | 'play'

export interface EngineStep extends StepBase {
  kind: 'engine'
  side: Side
  goal: Goal
  level: Level
  /** Lances do aluno até encerrar (em win, a partida segue até o fim). */
  movesGoal: number
  claim?: Claim
}

export type LessonStep = ExplainStep | PlayStep | PuzzlesStep | EngineStep

export interface Lesson {
  id: string
  area: Area
  title: string
  summary: string
  minutes: number
  /** Faixa de rapid a que a aula se destina. */
  range: [min: number, max: number]
  steps: LessonStep[]
}
