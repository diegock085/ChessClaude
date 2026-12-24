'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { PuzzleMessage, PuzzleSession } from '@/components/puzzle/puzzle-session'
import { themeName } from '@/core/puzzle/theme-list'
import type { PuzzleMode } from '@/core/puzzle/types'

const REVIEW_EMPTY = (
  <PuzzleMessage title="Revisão em dia" text="Seus próximos erros voltam nos dias certos. Aproveite para resolver problemas novos.">
    <Link className="botao botao-principal" href="/problemas/treino">Resolver problemas</Link>
  </PuzzleMessage>
)
const THEME_EMPTY = (
  <PuzzleMessage title="Nenhum problema deste tema" text="Escolha outro tema para continuar.">
    <Link className="botao botao-principal" href="/problemas">Ver temas</Link>
  </PuzzleMessage>
)

export function Trainer() {
  const params = useSearchParams()
  const theme = params.get('tema') ?? undefined
  const name = theme && themeName(theme)
  const mode: PuzzleMode = params.get('modo') === 'revisao' ? 'revisao' : name ? 'tema' : 'adaptativo'
  const title = mode === 'revisao' ? 'Revisão de erros' : mode === 'tema' ? (name ?? '') : 'Problemas do seu nível'
  return (
    <PuzzleSession
      // A chave recomeça o treino quando o modo ou o tema muda.
      key={`${mode}/${theme}`}
      mode={mode}
      title={title}
      theme={theme}
      firstId={params.get('id') ?? undefined}
      empty={mode === 'revisao' ? REVIEW_EMPTY : THEME_EMPTY}
    />
  )
}
