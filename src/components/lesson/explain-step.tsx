'use client'

import { useMemo, useState } from 'react'
import { Board } from '@/components/board/board'
import { useSound } from '@/components/ui/use-sound'
import { framesOf } from '@/core/lesson/position'
import type { ExplainStep } from '@/core/lesson/types'
import { sanToPt } from '@/core/notation/pt'
import { soundOfMove } from '@/core/sound/move-sound'
import { Paragraphs } from './rich-text'
import { StepLayout, type StepProps } from './step-layout'

export function ExplainView({ step, onDone, nextLabel }: StepProps<ExplainStep>) {
  const playSound = useSound()
  const frames = useMemo(() => framesOf(step, step.line), [step])
  const [index, setIndex] = useState(0)
  const last = frames.length - 1
  const frame = frames[index] ?? frames[0]!
  // Setas e marcas falam da posição final da linha.
  const atEnd = index === last

  function go(to: number) {
    setIndex(to)
    const san = to > index ? frames[to]?.san : undefined
    if (san) playSound(soundOfMove(san))
  }

  return (
    <StepLayout
      title={step.title}
      board={
        <Board
          id="aula" fen={frame.fen} orientation={step.side} lastMove={frame.lastMove}
          arrows={atEnd ? step.arrows : undefined} marks={atEnd ? step.marks : undefined}
        />
      }
    >
      {last > 0 && (
        <div className="mt-4 flex items-center gap-3">
          <button type="button" className="botao botao-discreto" disabled={index === 0} onClick={() => go(index - 1)}>Voltar lance</button>
          <button type="button" className={`botao ${atEnd ? 'botao-discreto' : 'botao-principal'}`} disabled={atEnd} onClick={() => go(index + 1)}>
            Avançar lance
          </button>
          <p aria-live="polite" className="font-bold text-buxo">{frame.san ? sanToPt(frame.san) : ''}</p>
        </div>
      )}
      <Paragraphs text={step.text} />
      <button type="button" className={`botao mt-6 w-full md:w-auto ${atEnd ? 'botao-principal' : 'botao-discreto'}`} onClick={onDone}>{nextLabel}</button>
    </StepLayout>
  )
}
