export type MoveSound = 'move' | 'capture' | 'castle' | 'promotion' | 'check'
export type SoundName = MoveSound | 'wrong' | 'solved'

/** Escolhe o som pelo lance em SAN. O xeque prevalece, por ser a informação mais importante. */
export function soundOfMove(san: string): MoveSound {
  if (/[+#]$/.test(san)) return 'check'
  if (san.includes('=')) return 'promotion'
  if (san.includes('x')) return 'capture'
  return san.startsWith('O-O') ? 'castle' : 'move'
}
