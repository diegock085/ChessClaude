import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { PHASE_THEMES, THEMES } from '../src/core/puzzle/theme-list'
import { type PuzzleManifest, toRow } from '../src/services/puzzles/format'
import { BANDS, Collector, decodeFrames, parseLine } from './lib/pipeline'

const URL_ = 'https://database.lichess.org/lichess_db_puzzle.csv.zst'
const FILE = '.cache/lichess_db_puzzle.csv.zst'
const DATE_FILE = '.cache/lichess_db_puzzle.date'
const OUT = 'public/puzzles'
const PER_BAND = 1550
const PER_THEME = 40
const HEADERS = { 'User-Agent': 'personal-chess-trainer/0.1' }

async function ensureSource(): Promise<string> {
  await mkdir('.cache', { recursive: true })
  if (!existsSync(FILE)) {
    console.log('Baixando o banco do Lichess (cerca de 311 MB)...')
    const res = await fetch(URL_, { headers: HEADERS })
    if (!res.ok || !res.body) throw new Error(`Download falhou: HTTP ${res.status}`)
    await pipeline(Readable.fromWeb(res.body as ReadableStream), createWriteStream(`${FILE}.part`))
    await rename(`${FILE}.part`, FILE)
    await writeFile(DATE_FILE, res.headers.get('last-modified') ?? '')
  }
  if (!existsSync(DATE_FILE)) {
    const res = await fetch(URL_, { method: 'HEAD', headers: HEADERS })
    await writeFile(DATE_FILE, res.headers.get('last-modified') ?? '')
  }
  return new Date(await readFile(DATE_FILE, 'utf8')).toISOString().slice(0, 10)
}

const sourceUpdatedAt = await ensureSource()
const shown = [...THEMES.map((t) => t.id), ...PHASE_THEMES]
const collector = new Collector({ perBand: PER_BAND, perTheme: PER_THEME, themes: THEMES.map((t) => t.id) })
let read = 0
for await (const line of decodeFrames(createReadStream(FILE, { highWaterMark: 1 << 20 }))) {
  const puzzle = parseLine(line)
  if (puzzle) collector.add(puzzle)
  if (++read % 1_000_000 === 0) console.log(`${read / 1_000_000} milhão(ões) de linhas`)
}

await mkdir(OUT, { recursive: true })
const manifest: PuzzleManifest = {
  source: URL_, sourceUpdatedAt, license: 'CC0-1.0', total: 0, bands: [], themes: {},
}
for (const band of BANDS) {
  const puzzles = collector.select(band).map((p) => ({ ...p, themes: p.themes.filter((t) => shown.includes(t)) }))
  for (const t of puzzles.flatMap((p) => p.themes)) manifest.themes[t] = (manifest.themes[t] ?? 0) + 1
  manifest.bands.push({ band, count: puzzles.length })
  manifest.total += puzzles.length
  await writeFile(`${OUT}/${band}.json`, JSON.stringify(puzzles.map(toRow)))
}
await writeFile(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2))
console.log(`${read} linhas lidas, ${manifest.total} problemas gravados`)
