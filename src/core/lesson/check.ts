import { Chess } from 'chess.js'
import { themeName } from '../puzzle/theme-list'
import { parseMarkup } from './markup'
import { framesOf, setupBoard } from './position'
import type { Lesson, LessonStep, PlayStep, PositionSource, Side } from './types'

const turnOf = (fen: string): Side => (fen.split(' ')[1] === 'w' ? 'white' : 'black')

/** A mesma posição com a vez trocada, para conferir ameaças citadas no texto. */
function passTurn(fen: string): string {
  const [pieces, turn, castling, , half, full] = fen.split(' ')
  return [pieces, turn === 'w' ? 'b' : 'w', castling, '-', half, full].join(' ')
}

function isLegal(fen: string, moves: readonly string[]): boolean {
  try {
    const chess = new Chess(fen)
    for (const san of moves) chess.move(san, { strict: true })
    return true
  } catch {
    return false
  }
}

const quotedMoves = (text: string) => parseMarkup(text).flatMap((p) => (p.moves ? [p.moves] : []))

/** Posições citáveis no texto do passo: da preparação ao fim da linha. */
function citable(source: PositionSource, line: string): string[] {
  return framesOf({ start: source.start }, [source.setup, line].filter(Boolean).join(' ')).map((f) => f.fen)
}

function checkText(texts: readonly string[], fens: readonly string[]): string[] {
  return texts.flatMap(quotedMoves)
    .filter((moves) => !fens.some((fen) => isLegal(fen, moves) || isLegal(passTurn(fen), moves)))
    .map((moves) => `lance impossível no texto: ${moves.join(' ')}`)
}

function checkPlay(step: PlayStep): string[] {
  const errors: string[] = []
  const chess = setupBoard(step)
  for (const [i, move] of step.moves.entries()) {
    const own = turnOf(chess.fen()) === step.side
    const before = chess.fen()
    if (own && !move.goal) errors.push(`lance ${i + 1} (${move.san}) sem objetivo`)
    if (!own && (move.goal || move.accept || move.mistakes)) errors.push(`lance ${i + 1} (${move.san}) é do adversário, mas tem orientação`)
    for (const [san, text] of Object.entries({ ...move.accept, ...move.mistakes })) {
      if (san === move.san) errors.push(`${san} é o lance da aula e também uma alternativa`)
      if (!isLegal(before, [san])) errors.push(`alternativa ilegal: ${san}`)
      else {
        const after = new Chess(before)
        after.move(san)
        errors.push(...checkText([text], [before, after.fen()]))
      }
    }
    chess.move(move.san, { strict: true })
    errors.push(...checkText([move.goal ?? '', move.note ?? ''], [before, chess.fen()]))
  }
  const last = step.moves.at(-1)
  if (!last?.goal) errors.push('o último lance deve ser do aluno')
  return errors
}

function checkStep(step: LessonStep): string[] {
  if (step.text.length === 0) return ['passo sem texto']
  if (step.kind === 'puzzles') return themeName(step.theme) ? [] : [`tema desconhecido: ${step.theme}`]
  const line = step.kind === 'explain' ? (step.line ?? '') : step.kind === 'play' ? step.moves.map((m) => m.san).join(' ') : ''
  const errors = checkText(step.text, citable(step, line))
  if (step.kind === 'play') errors.push(...checkPlay(step))
  if (step.kind === 'explain') {
    const end = new Chess(framesOf(step, line).at(-1)?.fen)
    for (const arrow of step.arrows ?? []) {
      if (!end.get(arrow.slice(0, 2) as 'a1')) errors.push(`seta sem peça na origem: ${arrow}`)
    }
  }
  return errors
}

/** Confere lances, posições e textos com as regras do xadrez, sem avaliar força. */
export function checkLesson(lesson: Lesson): string[] {
  return lesson.steps.flatMap((step, i) => {
    const where = `${lesson.id}, passo ${i + 1} (${step.title})`
    try {
      return checkStep(step).map((e) => `${where}: ${e}`)
    } catch (cause) {
      return [`${where}: ${cause instanceof Error ? cause.message : String(cause)}`]
    }
  })
}

