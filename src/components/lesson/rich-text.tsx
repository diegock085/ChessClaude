import { parseMarkup } from '@/core/lesson/markup'

/** Texto de aula, com os lances em destaque e em notação brasileira. */
export function RichText({ children }: { children: string }) {
  return parseMarkup(children).map((part, i) =>
    part.moves ? <strong key={i} className="whitespace-nowrap text-buxo">{part.text}</strong> : part.text,
  )
}

export function Paragraphs({ text }: { text: readonly string[] }) {
  return (
    <div className="mt-4 max-w-prose space-y-3">
      {text.map((p) => <p key={p}><RichText>{p}</RichText></p>)}
    </div>
  )
}
