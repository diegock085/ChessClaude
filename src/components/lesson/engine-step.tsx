'use client'

import { Board } from '@/components/board/board'
import { useSound } from '@/components/ui/use-sound'
import type { EngineStep, Goal } from '@/core/lesson/types'
import { sanToPt } from '@/core/notation/pt'
import { Paragraphs } from './rich-text'
import { StepLayout, type StepProps } from './step-layout'
import { usePractice } from './use-practice'

const SLIP: Record<Goal, string> = {
  win: 'Com esse lance, a vitória escapa.',
  keep: 'Com esse lance, a vantagem escapa.',
  draw: 'Com esse lance, o empate escapa.',
  play: 'Esse lance deixa sua posição perdida.',
}

export function EngineView({ step, onDone, nextLabel }: StepProps<EngineStep>) {
  const p = usePractice(step, useSound())
  const side = step.side === 'white' ? 'brancas' : 'pretas'

  function message(): string {
    if (p.failed) return 'O adversário não respondeu.'
    if (p.result) return p.result.text
    if (p.slip) return SLIP[step.goal]
    return p.canPlay ? `Sua vez, de ${side}.` : 'O adversário está pensando…'
  }

  return (
    <StepLayout
      title={step.title}
      board={
        <Board id="aula" fen={p.view.fen} orientation={step.side} lastMove={p.view.lastMove}
          wrongSquare={p.slip ? p.view.lastMove?.to : null} onMove={p.canPlay ? p.play : undefined} />
      }
    >
      <p aria-live="polite" className={`mt-3 text-xl font-bold ${p.slip || p.failed || p.result?.success === false ? 'text-erro' : ''} ${p.result?.success ? 'text-certo' : ''}`}>
        {message()}
      </p>
      {step.goal !== 'win' && !p.result && <p className="text-osso-fosco">Lance {Math.min(p.moveCount + (p.canPlay ? 1 : 0), step.movesGoal)} de {step.movesGoal}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {p.failed && <button type="button" className="botao botao-principal" onClick={p.retry}>Tentar de novo</button>}
        {p.slip && !p.failed && (
          <>
            <button type="button" className="botao botao-principal" onClick={p.undo}>Refazer o lance</button>
            <button type="button" className="botao botao-discreto" onClick={p.accept}>Seguir assim</button>
          </>
        )}
        {p.result && (
          <>
            <button type="button" className={`botao ${p.result.success ? 'botao-principal' : 'botao-discreto'}`} onClick={onDone}>{nextLabel}</button>
            <button type="button" className={`botao ${p.result.success ? 'botao-discreto' : 'botao-principal'}`} onClick={p.restart}>Jogar de novo</button>
          </>
        )}
        {!p.result && !p.slip && <button type="button" className="botao botao-discreto" onClick={onDone}>Pular</button>}
      </div>
      <Paragraphs text={step.text} />
      {p.view.history.length > 0 && (
        <p className="mt-5 max-w-prose text-osso-fosco" aria-label="Lances jogados">{p.view.history.map(sanToPt).join('  ')}</p>
      )}
    </StepLayout>
  )
}
