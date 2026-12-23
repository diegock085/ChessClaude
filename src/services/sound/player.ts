import type { SoundName } from '@/core/sound/move-sound'
import { scheduleSound } from './synth'

/** Som que demora mais que isso para sair já perdeu o sentido. */
const MAX_DELAY = 300
let context: AudioContext | undefined

/**
 * O navegador só libera áudio depois de um toque ou tecla. Antes disso o som é
 * descartado, em vez de ficar na fila e tocar fora de hora.
 */
export function playSound(name: SoundName): void {
  if (navigator.userActivation?.hasBeenActive === false) return
  try {
    context ??= new AudioContext()
    const ctx = context
    const asked = performance.now()
    const start = () => performance.now() - asked < MAX_DELAY && scheduleSound(ctx, name, ctx.currentTime + 0.005)
    if (ctx.state === 'running') start()
    else ctx.resume().then(start, () => undefined)
  } catch (cause) {
    // Sem áudio, o treino continua igual.
    console.warn('Som indisponível', cause)
  }
}
