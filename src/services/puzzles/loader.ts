import { bandsAround } from '@/core/puzzle/select'
import type { Puzzle } from '@/core/puzzle/types'
import { fromRow, type PuzzleManifest, type PuzzleRow } from './format'

const ENOUGH = 12

export function createPuzzleLoader(fetch: (url: string) => Promise<Response>) {
  const files = new Map<string, Promise<unknown>>()

  function load<T>(name: string): Promise<T> {
    const saved = files.get(name)
    if (saved) return saved as Promise<T>
    const request = fetch(`/puzzles/${name}.json`).then((res) => {
      if (!res.ok) throw new Error(`Não foi possível carregar os problemas (HTTP ${res.status})`)
      return res.json()
    })
    // Uma falha não pode ficar guardada: a próxima tentativa baixa de novo.
    request.catch(() => files.delete(name))
    files.set(name, request)
    return request as Promise<T>
  }

  const manifest = () => load<PuzzleManifest>('manifest')

  async function loadBands(bands: number[]): Promise<Puzzle[]> {
    return (await Promise.all(bands.map((b) => load<PuzzleRow[]>(String(b))))).flat().map(fromRow)
  }

  /** Problemas perto do alvo. Com tema raro, usa todas as faixas. */
  async function pool(target: number, theme?: string): Promise<Puzzle[]> {
    const all = (await manifest()).bands.map((b) => b.band)
    const near = await loadBands(bandsAround(target, all))
    if (!theme || near.filter((p) => p.themes.includes(theme)).length >= ENOUGH) return near
    return loadBands(all)
  }

  return { manifest, pool }
}
