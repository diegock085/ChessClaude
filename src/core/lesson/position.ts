import { Chess } from 'chess.js'
import type { PositionSource } from './types'

export const splitLine = (line: string | undefined): string[] => line?.split(' ').filter(Boolean) ?? []

/** Aplica a preparação do passo. Lança erro se algum lance for ilegal. */
export function setupBoard({ start, setup }: PositionSource): Chess {
  const chess = start ? new Chess(start) : new Chess()
  for (const san of splitLine(setup)) chess.move(san, { strict: true })
  return chess
}

export const finalPosition = (source: PositionSource): string => setupBoard(source).fen()

export interface Frame {
  fen: string
  san?: string
  lastMove?: { from: string; to: string }
}

/** Uma imagem por lance da linha, começando pela posição inicial do passo. */
export function framesOf(source: PositionSource, line: string | undefined): Frame[] {
  const chess = setupBoard(source)
  const frames: Frame[] = [{ fen: chess.fen() }]
  for (const san of splitLine(line)) {
    const move = chess.move(san, { strict: true })
    frames.push({ fen: chess.fen(), san: move.san, lastMove: { from: move.from, to: move.to } })
  }
  return frames
}
