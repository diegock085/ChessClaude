'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { OWN_TITLE, PuzzleMessage, PuzzleSession } from '@/components/puzzle/puzzle-session'
import { themeName } from '@/core/puzzle/theme-list'
import type { PuzzleMode } from '@/core/puzzle/types'

const REVIEW_EMPTY = (
  <PuzzleMessage title="Revisão em dia" text="Seus próximos erros voltam nos dias certos. Aproveite para resolver problemas novos.">
    <Link className="botao botao-principal" href="/problemas/treino">Resolver problemas</Link>
  </PuzzleMessage>
)
const OWN_EMPTY = (
  <PuzzleMessage title="Nenhum erro novo" text="Os que você já tentou voltam na revisão. Analise mais partidas para encontrar outros.">
    <Link className="botao botao-principal" href="/problemas/partidas">Analisar partidas</Link>
  </PuzzleMessage>
)
const THEME_EMPTY = (
  <PuzzleMessage title="Nenhum problema deste tema" text="Escolha outro tema para continuar.">
    <Link className="botao botao-principal" href="/problemas">Ver temas</Link>
  </PuzzleMessage>
)

function modeOf(requested: string | null, hasTheme: boolean): PuzzleMode {
  if (requested === 'revisao') return 'revisao'
  if (requested === 'partidas') return 'partida'
  return hasTheme ? 'tema' : 'adaptativo'
}

export function Trainer() {
  const params = useSearchParams()
  const theme = params.get('tema') ?? undefined
  const name = theme && themeName(theme)
  const mode = modeOf(params.get('modo'), Boolean(name))
  const titles: Record<PuzzleMode, string> = {
    revisao: 'Revisão de erros', partida: OWN_TITLE, tema: name ?? '', adaptativo: 'Problemas do seu nível',
  }
  return (
    <PuzzleSession
      // A chave recomeça o treino quando o modo ou o tema muda.
      key={`${mode}/${theme}`}
      mode={mode}
      title={titles[mode]}
      theme={theme}
      firstId={params.get('id') ?? undefined}
      empty={mode === 'revisao' ? REVIEW_EMPTY : mode === 'partida' ? OWN_EMPTY : THEME_EMPTY}
    />
  )
}
