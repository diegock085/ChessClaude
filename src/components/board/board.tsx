'use client'

import { useEffect, useRef, useState } from 'react'
import { Chessboard, defaultPieces } from 'react-chessboard'
import { legalTargets, needsPromotion } from '@/core/puzzle/session'
import type { BoardMove } from '@/core/puzzle/types'

interface BoardProps {
  id: string
  fen: string
  orientation: 'white' | 'black'
  lastMove?: { from: string; to: string }
  /** Casa destacada pela dica. */
  hintSquare?: string | null
  wrongSquare?: string | null
  /** Setas das aulas, como "c4f7". */
  arrows?: readonly string[]
  /** Casas em destaque nas aulas. */
  marks?: readonly string[]
  /** Sem esta função, o tabuleiro é só para olhar. */
  onMove?: (move: BoardMove) => void
}

const LIGHT = '#e2be8a'
const DARK = '#8c4f36'
const PROMOTIONS = [
  { code: 'q', name: 'Dama' },
  { code: 'n', name: 'Cavalo' },
  { code: 'r', name: 'Torre' },
  { code: 'b', name: 'Bispo' },
]

const tint = (color: string): React.CSSProperties => ({ backgroundImage: `linear-gradient(${color}, ${color})` })
const LAST_MOVE = tint('rgb(63 138 146 / 0.55)')
const SELECTED = tint('rgb(32 104 114 / 0.8)')
const HINT: React.CSSProperties = { boxShadow: 'inset 0 0 0 0.3rem #0f5f6b' }
const WRONG = tint('rgb(200 50 30 / 0.65)')
const ARROW = '#0f5f6b'
const DOT: React.CSSProperties = { backgroundImage: 'radial-gradient(circle, rgb(12 30 34 / 0.5) 19%, transparent 20%)' }
const RING: React.CSSProperties = { backgroundImage: 'radial-gradient(circle, transparent 62%, rgb(12 30 34 / 0.55) 63%)' }

/** Peças presentes na posição, por casa. Ex.: { e1: 'wK' }. */
function piecesOf(fen: string): Map<string, string> {
  const pieces = new Map<string, string>()
  const rows = fen.split(' ')[0]?.split('/') ?? []
  for (const [r, row] of rows.entries()) {
    let file = 0
    for (const c of row) {
      if (/\d/.test(c)) {
        file += Number(c)
        continue
      }
      pieces.set(`${'abcdefgh'[file]}${8 - r}`, `${c === c.toUpperCase() ? 'w' : 'b'}${c.toUpperCase()}`)
      file++
    }
  }
  return pieces
}

const DRAG_DISTANCE = 6

function squareAt(x: number, y: number): string | null {
  for (const element of document.elementsFromPoint(x, y)) {
    const square = element.closest<HTMLElement>('[data-square]')?.dataset.square
    if (square) return square
  }
  return null
}

export function Board({ id, fen, orientation, lastMove, hintSquare, wrongSquare, arrows, marks, onMove }: BoardProps) {
  // Guardar a posição junto da escolha descarta seleções antigas quando o tabuleiro muda.
  const [selection, setSelection] = useState<{ fen: string; square: string } | null>(null)
  const [promotion, setPromotion] = useState<{ fen: string; from: string; to: string } | null>(null)
  const selected = onMove && selection?.fen === fen ? selection.square : null
  const promoting = onMove && promotion?.fen === fen ? promotion : null

  const pieces = piecesOf(fen)
  const turn = fen.split(' ')[1]
  const targets = selected ? legalTargets(fen, selected) : []

  const styles: Record<string, React.CSSProperties> = {}
  const mark = (square: string | null | undefined, style: React.CSSProperties) => {
    if (square) styles[square] = { ...styles[square], ...style }
  }
  mark(lastMove?.from, LAST_MOVE)
  mark(lastMove?.to, LAST_MOVE)
  for (const m of marks ?? []) mark(m, HINT)
  mark(selected, SELECTED)
  for (const t of targets) mark(t, pieces.has(t) ? RING : DOT)
  mark(hintSquare, HINT)
  mark(wrongSquare, WRONG)

  function attempt(from: string, to: string): boolean {
    if (!onMove || !legalTargets(fen, from).includes(to)) return false
    setSelection(null)
    if (needsPromotion(fen, from, to)) setPromotion({ fen, from, to })
    else onMove({ from, to })
    return true
  }

  /**
   * O arraste com dedo ou mouse é resolvido aqui: a biblioteca perde o lance quando
   * a peça é solta antes de o React redesenhar. O teclado continua com ela.
   */
  const press = useRef<{ from: string; x: number; y: number } | null>(null)
  const usingPointer = useRef(false)
  const attemptRef = useRef(attempt)
  useEffect(() => {
    attemptRef.current = attempt
  })
  useEffect(() => {
    const release = (e: PointerEvent) => {
      const start = press.current
      press.current = null
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_DISTANCE) return
      const to = squareAt(e.clientX, e.clientY)
      if (to && to !== start.from) attemptRef.current(start.from, to)
    }
    const cancel = () => {
      press.current = null
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', cancel)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', cancel)
    }
  }, [])

  function startPress(e: React.PointerEvent) {
    usingPointer.current = true
    const from = e.isPrimary && e.button === 0 ? squareAt(e.clientX, e.clientY) : null
    press.current = from && !promoting ? { from, x: e.clientX, y: e.clientY } : null
  }

  function tap(square: string) {
    if (!onMove || promoting) return
    if (selected && attempt(selected, square)) return
    const own = pieces.get(square)?.startsWith(turn ?? '-')
    setSelection(own && square !== selected ? { fen, square } : null)
  }

  return (
    <div className={onMove ? 'moldura relative' : 'moldura relative !touch-auto'} data-testid="tabuleiro" data-fen={fen}
      onPointerDownCapture={startPress} onKeyDownCapture={() => { usingPointer.current = false }}>
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation: orientation,
          lightSquareStyle: { backgroundColor: LIGHT },
          darkSquareStyle: { backgroundColor: DARK },
          lightSquareNotationStyle: { color: DARK },
          darkSquareNotationStyle: { color: LIGHT },
          alphaNotationStyle: { fontSize: '0.75rem', fontWeight: 700 },
          numericNotationStyle: { fontSize: '0.75rem', fontWeight: 700 },
          squareStyles: styles,
          animationDurationInMs: 220,
          allowDrawingArrows: false,
          arrows: (arrows ?? []).map((a) => ({ startSquare: a.slice(0, 2), endSquare: a.slice(2, 4), color: ARROW })),
          allowAutoScroll: false,
          dragActivationDistance: DRAG_DISTANCE,
          allowDragging: Boolean(onMove) && !promoting,
          canDragPiece: ({ piece }) => piece.pieceType.startsWith(turn ?? '-'),
          onPieceDrag: ({ square }) => square && setSelection({ fen, square }),
          onPieceDrop: ({ sourceSquare, targetSquare }) => {
            if (targetSquare && !usingPointer.current) attempt(sourceSquare, targetSquare)
            // A posição vem sempre do estado; o tabuleiro não move peças sozinho.
            return false
          },
          onSquareClick: ({ square }) => tap(square),
        }}
      />
      {promoting && (
        <div
          role="dialog"
          aria-label="Escolha a peça da promoção"
          className="absolute inset-0 z-10 flex items-center justify-center bg-feltro-fundo/70"
          onKeyDown={(e) => e.key === 'Escape' && setPromotion(null)}
        >
          <div className="rounded-md bg-feltro p-3">
            <div className="flex gap-1">
              {PROMOTIONS.map(({ code, name }, i) => (
                <button
                  key={code}
                  type="button"
                  autoFocus={i === 0}
                  aria-label={name}
                  className={`size-16 rounded-sm ${i % 2 ? 'bg-jacaranda' : 'bg-buxo'}`}
                  onClick={() => {
                    setPromotion(null)
                    onMove?.({ from: promoting.from, to: promoting.to, promotion: code })
                  }}
                >
                  {defaultPieces[`${turn}${code.toUpperCase()}`]?.()}
                </button>
              ))}
            </div>
            <button type="button" className="mt-2 min-h-11 w-full text-osso-fosco" onClick={() => setPromotion(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
