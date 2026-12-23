import type { SoundName } from '@/core/sound/move-sound'

/** Sons sintetizados: nenhum arquivo de áudio nem licença de terceiros. */
type Voice = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

function fade(ctx: BaseAudioContext, out: AudioNode, at: number, peak: number, length: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(out)
  return gain
}

function tone(ctx: BaseAudioContext, out: AudioNode, at: number, hz: number, peak: number, length: number, type: OscillatorType = 'sine') {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(hz, at)
  osc.connect(fade(ctx, out, at, peak, length))
  osc.start(at)
  osc.stop(at + length)
}

/** Estalo do contato: ruído curto filtrado. */
function click(ctx: BaseAudioContext, out: AudioNode, at: number, hz: number, peak: number, length: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = 1.2
  source.connect(filter)
  filter.connect(fade(ctx, out, at, peak, length))
  source.start(at)
}

/** Peça de madeira pousando no tabuleiro: estalo mais duas ressonâncias. */
function wood(ctx: BaseAudioContext, out: AudioNode, at: number, pitch = 1, strength = 1) {
  click(ctx, out, at, 1900 * pitch, 0.5 * strength, 0.03)
  tone(ctx, out, at, 240 * pitch, 0.45 * strength, 0.09)
  tone(ctx, out, at, 560 * pitch, 0.2 * strength, 0.05)
}

const VOICES: Record<SoundName, Voice> = {
  move: (ctx, out, at) => wood(ctx, out, at),
  capture: (ctx, out, at) => {
    wood(ctx, out, at, 1.7, 0.8)
    wood(ctx, out, at + 0.055, 0.85, 1.2)
  },
  castle: (ctx, out, at) => {
    wood(ctx, out, at)
    wood(ctx, out, at + 0.12, 0.9)
  },
  promotion: (ctx, out, at) => {
    wood(ctx, out, at)
    tone(ctx, out, at + 0.06, 523, 0.14, 0.25, 'triangle')
    tone(ctx, out, at + 0.15, 784, 0.14, 0.35, 'triangle')
  },
  check: (ctx, out, at) => {
    wood(ctx, out, at, 1.1)
    tone(ctx, out, at + 0.03, 880, 0.13, 0.22, 'triangle')
  },
  wrong: (ctx, out, at) => {
    tone(ctx, out, at, 175, 0.35, 0.16, 'triangle')
    tone(ctx, out, at + 0.11, 139, 0.35, 0.24, 'triangle')
  },
  solved: (ctx, out, at) => {
    for (const [i, hz] of [523, 659, 784].entries()) tone(ctx, out, at + 0.14 + i * 0.09, hz, 0.16, 0.4, 'triangle')
  },
}

export function scheduleSound(ctx: BaseAudioContext, name: SoundName, at: number) {
  VOICES[name](ctx, ctx.destination, at)
}
