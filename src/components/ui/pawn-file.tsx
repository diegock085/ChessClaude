import { defaultPieces } from 'react-chessboard'

/** Casas da 2ª à 8ª: seis avanços até a promoção. */
const SQUARES = 7
export const DAILY_GOAL = SQUARES - 1

/** A coluna do peão: cada problema resolvido no dia avança uma casa. */
export function PawnFile({ solved }: { solved: number }) {
  const position = Math.min(solved, DAILY_GOAL)
  const promoted = position === DAILY_GOAL
  const left = DAILY_GOAL - position
  const text = promoted
    ? `Peão promovido: ${solved} problemas resolvidos hoje.`
    : `${left === 1 ? 'Falta 1 problema' : `Faltam ${left} problemas`} para promover o peão de hoje.`
  return (
    <div>
      <div className="flex max-w-sm" aria-hidden="true">
        {Array.from({ length: SQUARES }, (_, i) => (
          <div key={i} className={`aspect-square flex-1 ${i % 2 ? 'bg-jacaranda' : 'bg-buxo'} ${i < position ? 'opacity-45' : ''}`}>
            {i === position && defaultPieces[promoted ? 'wQ' : 'wP']?.()}
          </div>
        ))}
      </div>
      <p className="mt-2 text-osso-fosco">{text}</p>
    </div>
  )
}
