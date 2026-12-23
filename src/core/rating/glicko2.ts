/** Glicko-2, conforme http://www.glicko.net/glicko/glicko2.pdf */
export interface GlickoRating {
  rating: number
  rd: number
  volatility: number
}

export interface GlickoResult {
  rating: number
  rd: number
  score: 0 | 1
}

const SCALE = 173.7178
const TAU = 0.5
const EPSILON = 1e-6
const MIN_RATING = 400
const MAX_RATING = 3000
const MIN_RD = 60
const MAX_RD = 350

export const INITIAL_RD = 350
export const INITIAL_VOLATILITY = 0.06

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI))
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

function nextVolatility(sigma: number, phi: number, v: number, delta: number): number {
  const a = Math.log(sigma * sigma)
  const f = (x: number) => {
    const ex = Math.exp(x)
    const d = phi * phi + v + ex
    return (ex * (delta * delta - d)) / (2 * d * d) - (x - a) / (TAU * TAU)
  }
  let A = a
  let B: number
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v)
  } else {
    let k = 1
    while (f(a - k * TAU) < 0) k++
    B = a - k * TAU
  }
  let fA = f(A)
  let fB = f(B)
  while (Math.abs(B - A) > EPSILON) {
    const C = A + ((A - B) * fA) / (fB - fA)
    const fC = f(C)
    if (fC * fB <= 0) {
      A = B
      fA = fB
    } else {
      fA /= 2
    }
    B = C
    fB = fC
  }
  return Math.exp(A / 2)
}

export function updateGlicko2(player: GlickoRating, results: GlickoResult[]): GlickoRating {
  const mu = (player.rating - 1500) / SCALE
  const phi = player.rd / SCALE
  let information = 0
  let surprise = 0
  for (const r of results) {
    const gj = g(r.rd / SCALE)
    const e = 1 / (1 + Math.exp(-gj * (mu - (r.rating - 1500) / SCALE)))
    information += gj * gj * e * (1 - e)
    surprise += gj * (r.score - e)
  }
  const v = 1 / information
  const volatility = nextVolatility(player.volatility, phi, v, v * surprise)
  const phiStar = Math.sqrt(phi * phi + volatility * volatility)
  const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v)
  return { rating: 1500 + SCALE * (mu + newPhi * newPhi * surprise), rd: SCALE * newPhi, volatility }
}

/** Trata cada problema como uma partida e mantém o rating capaz de se mover. */
export function updatePuzzleRating(
  player: GlickoRating,
  puzzle: { rating: number; rd: number },
  correct: boolean,
): GlickoRating {
  const next = updateGlicko2(player, [{ rating: puzzle.rating, rd: puzzle.rd, score: correct ? 1 : 0 }])
  return {
    rating: clamp(next.rating, MIN_RATING, MAX_RATING),
    rd: clamp(next.rd, MIN_RD, MAX_RD),
    volatility: next.volatility,
  }
}

export function expectedScore(player: number, puzzle: number): number {
  return 1 / (1 + 10 ** ((puzzle - player) / 400))
}
