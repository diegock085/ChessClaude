interface StepLayoutProps {
  title: string
  board: React.ReactNode
  children: React.ReactNode
}

/** Tabuleiro de um lado, conversa do outro. No celular, um sobre o outro. */
export function StepLayout({ title, board, children }: StepLayoutProps) {
  return (
    <div className="gap-10 md:grid md:grid-cols-[minmax(0,min(36rem,calc(100dvh-11rem)))_minmax(16rem,1fr)]">
      <div>{board}</div>
      <section className="px-5 pt-4 md:px-0 md:pt-2">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {children}
      </section>
    </div>
  )
}

export interface StepProps<T> {
  step: T
  /** Leva ao próximo passo. */
  onDone: () => void
  /** Texto do botão que avança. */
  nextLabel: string
}
