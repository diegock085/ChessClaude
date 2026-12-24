import { BLOCKS, type Block, currentBlock, type DailySession, targets } from '@/core/daily/session'

export const BLOCK_NAMES: Record<Block, string> = { revisao: 'Revisão', problemas: 'Problemas', aula: 'Aula' }

export const BLOCK_DONE: Record<Block, string> = { revisao: 'feita', problemas: 'feitos', aula: 'feita' }

/** Os três blocos do treino, com larguras proporcionais ao tempo de cada um. */
export function BlockStrip({ session }: { session: DailySession }) {
  const goal = targets(session)
  const current = currentBlock(session)
  function status(block: Block): string {
    if (session.done[block]) return BLOCK_DONE[block]
    return `${Math.max(1, Math.ceil((goal[block] - session.seconds[block]) / 60))} min`
  }
  return (
    <ol className="flex gap-2 px-5 pt-2 pb-3 md:px-0 md:pt-0 md:pb-5" aria-label="Blocos do treino">
      {BLOCKS.map((block) => (
        <li key={block} style={{ flexGrow: goal[block] }} className="basis-20" aria-current={block === current ? 'step' : undefined}>
          <progress
            className="passos block w-full" max={goal[block]}
            value={session.done[block] ? goal[block] : Math.min(session.seconds[block], goal[block])}
            aria-label={`Andamento: ${BLOCK_NAMES[block]}`}
          />
          <p className={`mt-1 text-base leading-tight ${block === current ? 'font-bold' : 'text-osso-fosco'}`}>
            {BLOCK_NAMES[block]} <span className="whitespace-nowrap font-normal text-osso-fosco">{status(block)}</span>
          </p>
        </li>
      ))}
    </ol>
  )
}
