/**
 * Confere as aulas com o Stockfish e a tablebase: o lance ensinado é bom, as
 * alternativas aceitas servem, os erros apontados são erros e as avaliações do
 * texto batem. Termina com código 1 se algo falhar.
 *
 * As avaliações ficam em scripts/data, para o build conferir tudo sem motor nem rede.
 * Com --cached, uma posição nova sem avaliação salva é erro: rode lessons:verify.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { Chess } from 'chess.js'
import { LESSONS } from '../src/content/lessons'
import { checkLesson } from '../src/core/lesson/check'
import { framesOf, setupBoard } from '../src/core/lesson/position'
import { flipVerdict } from '../src/core/lesson/practice'
import type { Claim, LessonStep, PlayStep, Verdict } from '../src/core/lesson/types'
import { createTablebase, type TablebaseResult } from '../src/services/tablebase/client'
import type { Engine } from '../src/services/engine/client'
import { openNodeEngine } from './lib/node-engine'

const NODES = 700_000
/** Quanto o lance pode perder, em centésimos de peão, frente ao melhor. */
const MAX_MAIN_LOSS = 60
const MAX_ACCEPT_LOSS = 90
const MIN_MISTAKE_LOSS = 80
/** Com a partida já decidida, diferenças grandes entre lances vencedores não importam. */
const DECIDED = 400
const MAX_DECIDED_LOSS = 250
const CACHE = 'scripts/data/avaliacoes.json'
const ENGINE = `stockfish.js 19.0.2 lite, ${NODES} nós`
const VALUE: Record<Verdict, number> = { loss: 0, draw: 1, win: 2 }

interface Saved {
  engine: string
  tablebase: Record<string, TablebaseResult>
  /** Centésimos de peão, para quem joga. */
  evals: Record<string, number>
}

const cachedOnly = process.argv.includes('--cached')
const EMPTY: Saved = { engine: ENGINE, tablebase: {}, evals: {} }
const file: Saved = await readFile(CACHE, 'utf8').then((text) => JSON.parse(text) as Saved, () => EMPTY)
// Outra versão do motor ou outro limite de nós pede avaliações novas.
const old: Saved = file.engine === ENGINE ? file : { ...EMPTY, tablebase: file.tablebase }
/** Só o que as aulas atuais usam volta para o arquivo. */
const used: Saved = { engine: ENGINE, tablebase: {}, evals: {} }

let engine: Engine | undefined
const stockfish = () => (engine ??= openNodeEngine())

function needsSaved(fen: string): void {
  if (cachedOnly) throw new Error(`posição sem avaliação salva, rode npm run lessons:verify: ${fen}`)
}
const online = createTablebase((url, init) => fetch(url, { ...init, headers: { 'User-Agent': 'personal-chess-trainer/0.1' } }))

const pieces = (fen: string) => (fen.split(' ')[0]?.match(/[a-z]/gi) ?? []).length

async function exact(fen: string): Promise<TablebaseResult> {
  const known = used.tablebase[fen] ?? old.tablebase[fen]
  if (known) return (used.tablebase[fen] = known)
  needsSaved(fen)
  await new Promise((resolve) => setTimeout(resolve, 200))
  const result = await online.probe(fen)
  if (!result) throw new Error(`sem resposta da tablebase para ${fen}`)
  return (used.tablebase[fen] = result)
}

/** Avaliação para quem joga. */
async function evaluate(fen: string): Promise<number> {
  const known = used.evals[fen] ?? old.evals[fen]
  if (known !== undefined) return (used.evals[fen] = known)
  const chess = new Chess(fen)
  let cp = 0
  if (chess.isCheckmate()) cp = -10_000
  else if (!chess.isDraw()) {
    needsSaved(fen)
    const [best] = await stockfish().analyse(fen, { nodes: NODES, lines: 1 })
    if (!best) throw new Error(`o Stockfish não avaliou ${fen}`)
    cp = best.cp
  }
  return (used.evals[fen] = cp)
}

function after(fen: string, san: string): string {
  const chess = new Chess(fen)
  chess.move(san, { strict: true })
  return chess.fen()
}

type Role = 'main' | 'accept' | 'mistake'

async function checkMove(fen: string, san: string, role: Role): Promise<string | null> {
  const next = after(fen, san)
  if (pieces(fen) <= 7) {
    const best = (await exact(fen)).verdict
    const got = new Chess(next).isGameOver() ? (new Chess(next).isCheckmate() ? 'win' : 'draw') : flipVerdict((await exact(next)).verdict)
    const worse = VALUE[got] < VALUE[best]
    if (role === 'mistake' ? !worse : worse) return `${san} (${role}): resultado ${best} vira ${got}`
    return null
  }
  const kept = -(await evaluate(next))
  const loss = (await evaluate(fen)) - kept
  if (role !== 'mistake' && kept >= DECIDED && loss <= MAX_DECIDED_LOSS) return null
  const bad = role === 'mistake' ? loss < MIN_MISTAKE_LOSS : loss > (role === 'main' ? MAX_MAIN_LOSS : MAX_ACCEPT_LOSS)
  return bad ? `${san} (${role}): perde ${loss} centésimos frente ao melhor` : null
}

async function checkClaim(fen: string, claim: Claim): Promise<string | null> {
  const white = fen.split(' ')[1] === 'w'
  if ('result' in claim) {
    const chess = new Chess(fen)
    if (chess.isDraw()) return claim.result === 'draw' ? null : 'o texto não prevê o empate'
    const { verdict } = await exact(fen)
    const got = white ? verdict : flipVerdict(verdict)
    return got === claim.result ? null : `o texto afirma ${claim.result}, a tablebase diz ${got}`
  }
  const cp = (await evaluate(fen)) * (white ? 1 : -1)
  return cp >= claim.cp[0] && cp <= claim.cp[1] ? null : `avaliação ${cp} fora da faixa ${claim.cp.join(' a ')}`
}

async function checkPlay(step: PlayStep): Promise<(string | null)[]> {
  const errors: (string | null)[] = []
  let fen = setupBoard(step).fen()
  for (const move of step.moves) {
    if (move.goal) {
      errors.push(await checkMove(fen, move.san, 'main'))
      for (const san of Object.keys(move.accept ?? {})) errors.push(await checkMove(fen, san, 'accept'))
      for (const san of Object.keys(move.mistakes ?? {})) errors.push(await checkMove(fen, san, 'mistake'))
    }
    fen = after(fen, move.san)
  }
  return errors
}

async function checkStep(step: LessonStep): Promise<(string | null)[]> {
  if (step.kind === 'puzzles') return []
  const line = step.kind === 'explain' ? step.line : step.kind === 'play' ? step.moves.map((m) => m.san).join(' ') : ''
  const end = framesOf(step, line).at(-1)!.fen
  return [step.claim ? await checkClaim(end, step.claim) : null, ...(step.kind === 'play' ? await checkPlay(step) : [])]
}

let failures = 0
for (const lesson of LESSONS) {
  const problems = checkLesson(lesson)
  if (problems.length === 0) {
    for (const [i, step] of lesson.steps.entries()) {
      const found = (await checkStep(step)).filter((e) => e !== null)
      problems.push(...found.map((e) => `${lesson.id}, passo ${i + 1} (${step.title}): ${e}`))
    }
  }
  failures += problems.length
  console.log(`${problems.length ? 'FALHOU' : 'ok'}  ${lesson.title}`)
  for (const p of problems) console.log(`        ${p}`)
}
engine?.close()
if (!cachedOnly) await writeFile(CACHE, `${JSON.stringify(used, null, 1)}\n`)
const count = (o: object) => Object.keys(o).length
console.log(`${count(used.evals)} posições avaliadas pelo Stockfish, ${count(used.tablebase)} conferidas na tablebase, ${failures} falhas.`)
process.exitCode = failures ? 1 : 0
