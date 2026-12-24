import { describe, expect, it } from 'vitest'
import { createLatestRead } from '@/state/latest-read'

function deferred() {
  const waiting: ((v: string) => void)[] = []
  return { read: () => new Promise<string>((r) => waiting.push(r)), waiting }
}
const settle = () => new Promise((r) => setTimeout(r))

describe('leitura mais recente', () => {
  it('descarta a leitura que começou antes e terminou depois', async () => {
    const { read, waiting } = deferred()
    const latest = createLatestRead(read)
    const first = latest.read()
    const second = latest.read()
    waiting[1]!('novo')
    expect(await second).toBe('novo')
    waiting[0]!('velho')
    expect(await first).toBeNull()
  })
  it('relê quando algo foi gravado durante a leitura', async () => {
    const { read, waiting } = deferred()
    const latest = createLatestRead(read)
    const result = latest.read()
    latest.changed()
    waiting[0]!('velho')
    await settle()
    waiting[1]!('novo')
    expect(await result).toBe('novo')
  })
})
