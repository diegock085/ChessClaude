import { readFile } from 'node:fs/promises'
import { playMove, solutionMove, startPuzzle } from '../src/core/puzzle/session'
import { fromRow, type PuzzleManifest, type PuzzleRow } from '../src/services/puzzles/format'
import { bandOf, isValidPuzzle } from './lib/pipeline'

const read = async <T>(name: string) => JSON.parse(await readFile(`public/puzzles/${name}.json`, 'utf8')) as T
const manifest = await read<PuzzleManifest>('manifest')
const ids = new Set<string>()
const problems: string[] = []

for (const { band, count } of manifest.bands) {
  const rows = await read<PuzzleRow[]>(String(band))
  if (rows.length !== count) problems.push(`${band}: ${rows.length} problemas, manifesto diz ${count}`)
  for (const puzzle of rows.map(fromRow)) {
    if (ids.has(puzzle.id)) problems.push(`${puzzle.id}: repetido`)
    ids.add(puzzle.id)
    if (bandOf(puzzle.rating) !== band) problems.push(`${puzzle.id}: faixa errada`)
    if (!isValidPuzzle(puzzle)) problems.push(`${puzzle.id}: sequência inválida`)
    // Resolve com a mesma lógica usada no site.
    let state = startPuzzle(puzzle)
    for (let move = solutionMove(state); move; move = solutionMove(state)) {
      const outcome = playMove(state, move)
      if (outcome.result !== 'correct' && outcome.result !== 'solved') {
        problems.push(`${puzzle.id}: a solução não é aceita`)
        break
      }
      state = outcome.state
    }
  }
}
if (ids.size !== manifest.total) problems.push(`total ${ids.size}, manifesto diz ${manifest.total}`)
if (problems.length > 0) {
  console.error(problems.slice(0, 50).join('\n'))
  process.exit(1)
}
console.log(`${ids.size} problemas verificados`)
