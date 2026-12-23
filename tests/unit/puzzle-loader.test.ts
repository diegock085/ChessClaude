import { describe, expect, it, vi } from 'vitest'
import { createPuzzleLoader } from '@/services/puzzles/loader'

const manifest = { bands: [900, 1000, 1100, 1200].map((band) => ({ band, count: 1 })), themes: { pin: 1 }, total: 4 }
const files: Record<string, unknown> = {
  '/puzzles/manifest.json': manifest,
  '/puzzles/900.json': [['a', 'f', 'e2e4 e7e5', 950, 80, 'fork']],
  '/puzzles/1000.json': [['b', 'f', 'e2e4 e7e5', 1050, 80, 'fork']],
  '/puzzles/1100.json': [['c', 'f', 'e2e4 e7e5', 1150, 80, 'fork']],
  '/puzzles/1200.json': [['d', 'f', 'e2e4 e7e5', 1250, 80, 'pin']],
}
const ok = () => vi.fn(async (url: string) => new Response(JSON.stringify(files[url])))

describe('createPuzzleLoader', () => {
  it('baixa só as faixas próximas, uma vez cada', async () => {
    const fetch = ok()
    const loader = createPuzzleLoader(fetch)
    expect((await loader.pool(1010)).map((p) => p.id)).toEqual(['a', 'b', 'c'])
    await loader.pool(1010)
    expect(fetch).toHaveBeenCalledTimes(4)
  })
  it('amplia a busca quando o tema é raro por perto', async () => {
    expect((await createPuzzleLoader(ok()).pool(1010, 'pin')).map((p) => p.id)).toContain('d')
  })
  it('encontra um problema pelo id', async () => {
    expect((await createPuzzleLoader(ok()).pool(1010)).find((p) => p.id === 'b')?.moves).toEqual(['e2e4', 'e7e5'])
  })
  it('depois de uma falha, tenta de novo', async () => {
    let fail = true
    const good = ok()
    const loader = createPuzzleLoader(async (u) => (fail ? new Response('', { status: 500 }) : good(u)))
    await expect(loader.pool(1010)).rejects.toThrow(/problemas/)
    fail = false
    expect(await loader.pool(1010)).toHaveLength(3)
  })
})
