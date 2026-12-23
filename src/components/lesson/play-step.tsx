'use client'

import { useEffect, useState } from 'react'
import { Board } from '@/components/board/board'
import { useSound } from '@/components/ui/use-sound'
import { expectedMove, playLessonMove, type PlayResult, startPlay } from '@/core/lesson/player'
import type { PlayStep } from '@/core/lesson/types'
import type { BoardMove } from '@/core/puzzle/types'
import { soundOfMove } from '@/core/sound/move-sound'
import { Paragraphs, RichText } from './rich-text'
import { StepLayout, type StepProps } from './step-layout'

const REPLY_DELAY = 550

interface Feedback {
  result: PlayResult
  text: string | null
  wrongSquare: string | null
}

const TITLES: Partial<Record<PlayResult, string>> = {
  correct: 'Isso.',
  done: 'Isso.',
  accepted: 'Bom lance, mas não o desta aula.',
  mistake: 'Esse lance falha.',
  other: 'Não é o lance desta aula.',
}

export function PlayView({ step, onDone, nextLabel }: StepProps<PlayStep>) {
  const playSound = useSound()
  const [state, setState] = useState(() => startPlay(step))
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [preview, setPreview] = useState<{ fen: string; lastMove: BoardMove } | null>(null)
  const [help, setHelp] = useState<string | null>(null)
  const done = state.status === 'done' && !preview

  useEffect(() => {
    if (!preview) return
    const timer = setTimeout(() => {
      setPreview(null)
      // Só há som se o adversário respondeu depois do lance do aluno.
      const reply = state.fen === preview.fen ? undefined : state.history.at(-1)
      if (reply) playSound(soundOfMove(reply))
    }, REPLY_DELAY)
    return () => clearTimeout(timer)
  }, [preview, state, playSound])

  function play(move: BoardMove) {
    const outcome = playLessonMove(state, move)
    if (outcome.result === 'illegal') return
    const advanced = outcome.result === 'correct' || outcome.result === 'done'
    const own = outcome.state.history[state.history.length]
    playSound(advanced && own ? soundOfMove(own) : 'wrong')
    if (outcome.afterPlayerFen) setPreview({ fen: outcome.afterPlayerFen, lastMove: move })
    setState(outcome.state)
    setHelp(null)
    setFeedback({ result: outcome.result, text: outcome.note, wrongSquare: outcome.result === 'mistake' ? move.to : null })
  }

  function restart() {
    setState(startPlay(step))
    setFeedback(null)
    setHelp(null)
  }

  const canPlay = !preview && !done
  return (
    <StepLayout
      title={step.title}
      board={
        <Board
          id="aula" fen={preview?.fen ?? state.fen} orientation={step.side} lastMove={preview?.lastMove ?? state.lastMove}
          hintSquare={help} wrongSquare={feedback?.wrongSquare} onMove={canPlay ? play : undefined}
        />
      }
    >
      <div aria-live="polite">
        {feedback && (
          <div className="mt-3 max-w-prose">
            <p className={`text-xl font-bold ${feedback.result === 'mistake' ? 'text-erro' : feedback.result === 'correct' || feedback.result === 'done' ? 'text-certo' : ''}`}>
              {TITLES[feedback.result]}
            </p>
            {feedback.text && <p><RichText>{feedback.text}</RichText></p>}
          </div>
        )}
        {state.goal && !preview && <p className="mt-3 max-w-prose text-xl"><RichText>{state.goal}</RichText></p>}
        {done && <p className="mt-3">Você completou este passo.</p>}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        {done ? (
          <>
            <button type="button" className="botao botao-principal" onClick={onDone}>{nextLabel}</button>
            <button type="button" className="botao botao-discreto" onClick={restart}>Refazer</button>
          </>
        ) : (
          <>
            <button type="button" className="botao botao-discreto" disabled={!canPlay} onClick={() => setHelp(expectedMove(state)?.from ?? null)}>
              Mostrar a peça
            </button>
            <button type="button" className="botao botao-discreto" onClick={onDone}>Pular</button>
          </>
        )}
      </div>
      {state.history.length === 0 && <Paragraphs text={step.text} />}
    </StepLayout>
  )
}
