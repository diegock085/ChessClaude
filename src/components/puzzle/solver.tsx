'use client'

import { useCallback, useState } from 'react'
import { Board } from '@/components/board/board'
import { PawnFile } from '@/components/ui/pawn-file'
import { sanToPt } from '@/core/notation/pt'
import { parseTypedMove } from '@/core/notation/typed'
import type { BoardMove, Puzzle, PuzzleMode } from '@/core/puzzle/types'
import { themeName } from '@/core/puzzle/theme-list'
import { CALIBRATION_RD } from '@/core/puzzle/select'
import { localDay } from '@/core/stats/day'
import { solvedOn } from '@/core/stats/themes'
import { useSound } from '@/components/ui/use-sound'
import { recordAttempt } from '@/services/storage/repo'
import { useAppData } from '@/state/app-context'
import { type SolverResult, useSolver } from './use-solver'

interface SolverProps {
  puzzle: Puzzle
  mode: PuzzleMode
  title: string
  onNext: () => void
  /** Substitui o texto do botão que avança. */
  nextLabel?: string
}

const LABEL_NEXT: Record<PuzzleMode, string> = {
  adaptativo: 'Próximo problema',
  tema: 'Próximo problema',
  revisao: 'Continuar a revisão',
  partida: 'Próximo problema',
}

export function Solver({ puzzle, mode, title, onNext, nextLabel }: SolverProps) {
  const app = useAppData()
  const { db, refresh } = app
  const [result, setResult] = useState<SolverResult | null>(null)
  const [change, setChange] = useState<{ before: number; after: number } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const save = useCallback(
    async (r: SolverResult) => {
      setResult(r)
      setSaving(true)
      try {
        setChange(await recordAttempt(db, { ...r, puzzle, mode, now: new Date() }))
        await refresh()
        // Pede ao navegador para não apagar os dados; pode recusar, e o backup cobre isso.
        void navigator.storage?.persist?.()
      } catch (cause) {
        console.error('Falha ao salvar a tentativa', cause)
        setSaveFailed(true)
      } finally {
        setSaving(false)
      }
    },
    [db, mode, puzzle, refresh],
  )

  const s = useSolver(puzzle, save, useSound())
  const side = s.state.playerColor === 'white' ? 'Brancas jogam' : 'Pretas jogam'
  const clean = result?.correct && !result.hint

  function message(): string {
    if (s.solved && clean) return 'Resolvido.'
    if (s.solved) return 'Guardado para revisar amanhã.'
    if (s.revealing) return 'Veja a solução.'
    if (s.wrongSquare) return 'Não é esse. Procure outro lance.'
    if (s.hintSquare) return 'Jogue com a peça marcada.'
    if (s.state.ply > 1) return 'Certo. Continue.'
    return `${side}.`
  }

  return (
    <div className="gap-10 md:grid md:grid-cols-[minmax(0,min(36rem,calc(100dvh-9rem)))_minmax(16rem,1fr)]">
      <Board
        id="problema"
        fen={s.fen}
        orientation={s.state.playerColor}
        lastMove={s.lastMove}
        hintSquare={s.hintSquare}
        wrongSquare={s.wrongSquare}
        onMove={s.canPlay ? s.play : undefined}
      />
      <section className="px-5 pt-4 md:px-0 md:pt-2">
        <p className="text-osso-fosco">{title}</p>
        <h1 aria-live="polite" className={`mt-1 text-4xl ${s.wrongSquare ? 'text-erro' : ''} ${s.solved && clean ? 'text-certo' : ''}`}>
          {message()}
        </h1>

        {s.solved ? (
          <>
            <button type="button" className="botao botao-principal mt-4 w-full md:w-auto" disabled={saving} onClick={onNext}>
              {nextLabel ?? LABEL_NEXT[mode]}
            </button>
            <Summary puzzle={puzzle} mode={mode} change={change} rd={app.rating.rd} />
          </>
        ) : (
          <div className="mt-5 flex gap-3">
            {!s.hintUsed && (
              <button type="button" className="botao botao-discreto flex-1 md:flex-none" disabled={!s.canPlay} onClick={s.showHint}>
                Dica
              </button>
            )}
            <button type="button" className="botao botao-discreto flex-1 md:flex-none" disabled={!s.canPlay} onClick={s.showSolution}>
              Ver solução
            </button>
          </div>
        )}
        {saveFailed && (
          <p role="alert" className="mt-4 text-erro">
            Este resultado não foi salvo. Exporte um backup em Ajustes e recarregue a página.
          </p>
        )}

        <MoveList history={s.state.history} whiteStarts={s.state.playerColor === 'black'} />
        {!s.solved && <TypedMove fen={s.fen} disabled={!s.canPlay} onMove={s.play} />}
        <div className="mt-8">
          <PawnFile solved={solvedOn(app.attempts, localDay(new Date()))} />
        </div>
      </section>
    </div>
  )
}

function Summary({ puzzle, mode, change, rd }: {
  puzzle: Puzzle
  mode: PuzzleMode
  change: { before: number; after: number } | null
  rd: number
}) {
  const names = puzzle.themes.map(themeName).filter(Boolean)
  const delta = change ? Math.round(change.after) - Math.round(change.before) : 0
  return (
    <div className="mt-4 space-y-1">
      {names.length > 0 && <p>{names.join(', ')}</p>}
      {mode === 'adaptativo' && change && (
        <p data-testid="rating">
          Rating de problemas: <strong>{Math.round(change.after)}</strong>{' '}
          <span className={delta >= 0 ? 'text-certo' : 'text-erro'}>({delta >= 0 ? `+${delta}` : `−${-delta}`})</span>
          {rd > CALIBRATION_RD && <span className="block text-osso-fosco">Ainda calibrando: os saltos diminuem em breve.</span>}
        </p>
      )}
      {puzzle.game && <p>Na partida, você jogou <strong>{sanToPt(puzzle.game.played)}</strong>.</p>}
      <p>
        <a className="elo" href={puzzle.game?.url ?? `https://lichess.org/training/${puzzle.id}`} target="_blank" rel="noreferrer">
          {puzzle.game ? 'Ver a partida no chess.com' : 'Analisar no Lichess'}
        </a>
      </p>
    </div>
  )
}

function MoveList({ history, whiteStarts }: { history: string[]; whiteStarts: boolean }) {
  // As brancas abrem a lista quando o jogador tem as pretas, pois o adversário joga primeiro.
  const moves = whiteStarts ? history : ['…', ...history]
  const rows = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2))
  return (
    <ol className="mt-6 max-w-xs" aria-label="Lances jogados">
      {rows.map((row, i) => (
        <li key={i} className="grid grid-cols-2 border-b border-feltro-linha py-1">
          {row.map((san, j) => <span key={j}>{sanToPt(san)}</span>)}
        </li>
      ))}
    </ol>
  )
}

function TypedMove({ fen, disabled, onMove }: { fen: string; disabled: boolean; onMove: (m: BoardMove) => void }) {
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)
  return (
    <form
      className="mt-6 hidden max-w-xs md:block"
      onSubmit={(e) => {
        e.preventDefault()
        if (disabled) return
        const move = parseTypedMove(fen, text)
        setInvalid(!move)
        if (!move) return
        setText('')
        onMove(move)
      }}
    >
      <label htmlFor="lance" className="text-osso-fosco">Digitar o lance</label>
      <input
        id="lance" className="campo mt-1" value={text} autoComplete="off" placeholder="Cf3"
        aria-invalid={invalid} aria-describedby={invalid ? 'lance-erro' : undefined}
        onChange={(e) => { setText(e.target.value); setInvalid(false) }}
      />
      {invalid && <p id="lance-erro" className="mt-1 text-erro">Lance impossível nesta posição. Use, por exemplo, Cf3, exd5 ou b8=D.</p>}
    </form>
  )
}
