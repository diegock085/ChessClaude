import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type AppDb, openAppDb } from '@/services/storage/db'
import { createBackup, importBackup, MAX_BACKUP_SIZE, parseBackup, readBackupFile, restoreSafetyCopy } from '@/services/storage/backup'
import {
  ensurePuzzleRating, getSettings, listAttempts, listCards, recordAttempt, resetPuzzleRating, saveSettings,
} from '@/services/storage/repo'
import type { Puzzle } from '@/core/puzzle/types'

const puzzle: Puzzle = {
  id: '00sHx', fen: 'q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17',
  moves: ['e8d7', 'a2e6', 'd7d8', 'f7f8'], rating: 1300, rd: 80, themes: ['mateIn2', 'middlegame'],
}
const now = new Date(2026, 0, 10, 20, 0)
const base = { puzzle, mode: 'adaptativo' as const, correct: true, hint: false, seconds: 20, now }

let db: AppDb
let n = 0
beforeEach(async () => { db = await openAppDb(`teste-${n++}`) })

describe('rating de problemas', () => {
  it('começa pela faixa do rapid e não recomeça depois', async () => {
    expect((await ensurePuzzleRating(db, 1045)).rating).toBe(1200)
    expect((await ensurePuzzleRating(db, 1700)).rating).toBe(1200)
  })
})

describe('recordAttempt', () => {
  beforeEach(async () => { await ensurePuzzleRating(db, 1045) })

  it('acerto adaptativo sobe o rating e não cria revisão', async () => {
    const r = await recordAttempt(db, base)
    expect(r.after).toBeGreaterThan(r.before)
    expect(await listCards(db)).toEqual([])
    const [a] = await listAttempts(db)
    expect(a).toMatchObject({ puzzleId: '00sHx', correct: true, ratingBefore: r.before, ratingAfter: r.after })
  })
  it('erro desce o rating e cria revisão', async () => {
    const r = await recordAttempt(db, { ...base, correct: false })
    expect(r.after).toBeLessThan(r.before)
    expect((await listCards(db)).map((c) => c.id)).toEqual(['00sHx'])
  })
  it('dica conta como erro no rating', async () => {
    const r = await recordAttempt(db, { ...base, hint: true })
    expect(r.after).toBeLessThan(r.before)
    expect(await listCards(db)).toHaveLength(1)
  })
  it('tema e revisão não mexem no rating', async () => {
    for (const mode of ['tema', 'revisao'] as const) {
      const r = await recordAttempt(db, { ...base, mode, correct: false })
      expect(r.after).toBe(r.before)
    }
  })
  it('revisão certa adia o cartão; errada traz de volta no dia seguinte', async () => {
    await recordAttempt(db, { ...base, correct: false })
    const [first] = await listCards(db)
    const later = new Date(first!.dueAt + 3600_000)
    await recordAttempt(db, { ...base, mode: 'revisao', now: later })
    const [good] = await listCards(db)
    expect(good!.dueAt).toBeGreaterThan(later.getTime())
    const again = new Date(good!.dueAt + 3600_000)
    await recordAttempt(db, { ...base, mode: 'revisao', correct: false, now: again })
    const [bad] = await listCards(db)
    expect(bad!.dueAt - again.getTime()).toBeLessThanOrEqual(86_400_000)
  })
})

describe('backup', () => {
  const fill = async () => {
    await ensurePuzzleRating(db, 1045)
    await saveSettings(db, { username: 'danheuris', manualRapid: 1100 })
    await recordAttempt(db, { ...base, correct: false })
  }
  it('exporta, apaga e importa sem perder nada', async () => {
    await fill()
    const text = JSON.stringify(await createBackup(db, now))
    const other = await openAppDb(`outro-${n++}`)
    await importBackup(other, parseBackup(text))
    expect(await listAttempts(other)).toEqual(await listAttempts(db))
    expect(await listCards(other)).toEqual(await listCards(db))
    expect((await getSettings(other)).manualRapid).toBe(1100)
    expect((await ensurePuzzleRating(other, null)).rating).toBe((await ensurePuzzleRating(db, null)).rating)
  })
  it('substitui os dados e permite desfazer', async () => {
    await fill()
    const other = await openAppDb(`outro-${n++}`)
    await ensurePuzzleRating(other, 1500)
    await importBackup(db, parseBackup(JSON.stringify(await createBackup(other, now))))
    expect(await listAttempts(db)).toEqual([])
    expect(await restoreSafetyCopy(db)).toBe(true)
    expect(await listAttempts(db)).toHaveLength(1)
  })
  it('recusa arquivos inválidos, com motivo claro', async () => {
    await fill()
    const good = await createBackup(db, now)
    expect(() => parseBackup('nada')).toThrow(/JSON/)
    expect(() => parseBackup('{"a":1}')).toThrow(/backup/)
    expect(() => parseBackup(JSON.stringify({ ...good, schemaVersion: 99 }))).toThrow(/mais nova/)
    const badCard = structuredClone(good)
    badCard.data.reviewCards[0]!.puzzle.moves = ['a1a9', 'b1b2']
    expect(() => parseBackup(JSON.stringify(badCard))).toThrow(/backup/)
  })
  it('recusa arquivo grande demais sem ler o conteúdo', async () => {
    const text = vi.fn()
    await expect(readBackupFile({ size: MAX_BACKUP_SIZE + 1, text } as unknown as Blob)).rejects.toThrow(/grande/)
    expect(text).not.toHaveBeenCalled()
  })
  it('aceita backups feitos antes da opção de som', async () => {
    await fill()
    const old = JSON.parse(JSON.stringify(await createBackup(db, now)))
    delete old.data.settings.sound
    expect(parseBackup(JSON.stringify(old)).data.settings.sound).toBe(true)
  })
  it('leva a opção de som no backup', async () => {
    await saveSettings(db, { sound: false })
    expect(parseBackup(JSON.stringify(await createBackup(db, now))).data.settings.sound).toBe(false)
  })
  it('importação recusada não toca nos dados', async () => {
    await fill()
    expect(() => parseBackup('{}')).toThrow()
    expect(await listAttempts(db)).toHaveLength(1)
  })
})

describe('recalibrar', () => {
  it('recomeça o rating pelo rapid informado, sem apagar o histórico', async () => {
    await ensurePuzzleRating(db, 1045)
    await recordAttempt(db, base)
    const r = await resetPuzzleRating(db, 1500)
    expect(r).toMatchObject({ rating: 1600, rd: 350 })
    expect(await listAttempts(db)).toHaveLength(1)
  })
})
