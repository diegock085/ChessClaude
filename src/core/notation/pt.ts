const PIECES: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' }

/** Converte notação algébrica inglesa (SAN) para a brasileira: Nf3 vira Cf3. */
export function sanToPt(san: string): string {
  return san.replace(/[KQRBN]/g, (letter) => PIECES[letter] ?? letter)
}
