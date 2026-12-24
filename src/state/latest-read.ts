/** Garante que uma leitura lenta nunca substitua dados mais novos na tela. */
export function createLatestRead<T>(load: () => Promise<T>) {
  let started = 0
  let applied = 0
  let changes = 0
  return {
    /** Avisa que a tela já recebeu uma gravação; leituras em curso são refeitas. */
    changed: () => void changes++,
    /** Devolve null se uma leitura iniciada depois desta já terminou. */
    async read(): Promise<T | null> {
      const id = ++started
      let seen: number
      let value: T
      do {
        seen = changes
        value = await load()
      } while (seen !== changes)
      if (id < applied) return null
      applied = id
      return value
    },
  }
}
