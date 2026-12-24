import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type AppDb, openAppDb } from '@/services/storage/db'
import { createBackup, importBackup, MAX_BACKUP_SIZE, parseBackup, readBackupFile, restoreSafetyCopy } from '@/services/storage/backup'
import {
  ensurePuzzleRating, getSettings, listAttempts, listCards, listLessonProgress, recordAttempt, resetPuzzleRating,
  listSessions, saveLessonStep, saveSettings, listAnalysedGames, listOwnPuzzles, listTimedRuns, saveAnalysedGame, saveTimedRun, updateSession,
} from '@/services/storage/repo'
import { addTime, closeBlock, newSession } from '@/core/daily/session'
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

describe('progresso das aulas', () => {
  it('guarda o passo e a conclusão, sem perder a conclusão ao rever', async () => {
    await saveLessonStep(db, 'italiana', 3, false, now)
    expect(await listLessonProgress(db)).toEqual([{ id: 'italiana', step: 3, completedAt: null, updatedAt: now.getTime() }])
    await saveLessonStep(db, 'italiana', 8, true, now)
    await saveLessonStep(db, 'italiana', 0, false, new Date(now.getTime() + 5))
    expect(await listLessonProgress(db)).toMatchObject([{ step: 0, completedAt: now.getTime() }])
  })
  it('entra no backup, e backups da versão 1 continuam válidos', async () => {
    await saveLessonStep(db, 'italiana', 3, false, now)
    const backup = JSON.parse(JSON.stringify(await createBackup(db, now)))
    const other = await openAppDb(`outro-${n++}`)
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listLessonProgress(other)).toHaveLength(1)
    delete backup.data.lessonProgress
    backup.schemaVersion = 1
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listLessonProgress(other)).toEqual([])
  })
  it('atualiza o banco da versão 1 sem perder dados', async () => {
    const name = `v1-${n++}`
    const old = await openDB(name, 1, {
      upgrade(d) {
        for (const s of ['settings', 'puzzleRating', 'chesscomCache', 'safety']) d.createObjectStore(s)
        d.createObjectStore('attempts', { autoIncrement: true })
        d.createObjectStore('reviewCards', { keyPath: 'id' })
      },
    })
    await old.put('settings', { username: 'x', manualRapid: 900, lastBackupAt: null }, 'main')
    old.close()
    const upgraded = await openAppDb(name)
    expect(await getSettings(upgraded)).toMatchObject({ username: 'x', manualRapid: 900, sound: true })
    expect(await listLessonProgress(upgraded)).toEqual([])
  })
})

describe('treino do dia salvo', () => {
  it('cria a sessão e soma mudanças simultâneas sem perder nenhuma', async () => {
    await Promise.all([
      updateSession(db, '2026-01-10', now, (s) => addTime(s, 'revisao', 5, now)),
      updateSession(db, '2026-01-10', now, (s) => addTime(s, 'revisao', 7, now)),
    ])
    expect(await listSessions(db)).toMatchObject([{ day: '2026-01-10', seconds: { revisao: 12 } }])
  })
  it('entra no backup; os das versões 1 e 2 continuam válidos', async () => {
    await updateSession(db, '2026-01-10', now, (s) => closeBlock(s, 'revisao', now))
    const backup = JSON.parse(JSON.stringify(await createBackup(db, now)))
    const other = await openAppDb(`outro-${n++}`)
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listSessions(other)).toEqual(await listSessions(db))
    delete backup.data.dailySessions
    backup.schemaVersion = 2
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listSessions(other)).toEqual([])
  })
  it('recusa backup com data inventada', async () => {
    await updateSession(db, '2026-01-10', now, (s) => s)
    const backup = JSON.parse(JSON.stringify(await createBackup(db, now)))
    backup.data.dailySessions[0].day = 'ontem'
    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/backup/)
  })
  it('atualiza o banco da versão 2 sem perder dados', async () => {
    const name = `v2-${n++}`
    const old = await openDB(name, 2, {
      upgrade(d) {
        for (const s of ['settings', 'puzzleRating', 'chesscomCache', 'safety']) d.createObjectStore(s)
        d.createObjectStore('attempts', { autoIncrement: true })
        d.createObjectStore('reviewCards', { keyPath: 'id' })
        d.createObjectStore('lessonProgress', { keyPath: 'id' })
      },
    })
    await old.put('lessonProgress', { id: 'italiana', step: 2, completedAt: null, updatedAt: 1 })
    old.close()
    const upgraded = await openAppDb(name)
    expect(await listLessonProgress(upgraded)).toHaveLength(1)
    expect(await listSessions(upgraded)).toEqual([])
  })
})

describe('contra o relógio', () => {
  const run = { at: now.getTime(), minutes: 3 as const, score: 9, mistakes: 3, end: 'erros' as const }
  it('erro vai para a revisão; nada mexe no rating', async () => {
    await ensurePuzzleRating(db, 1045)
    const wrong = await recordAttempt(db, { ...base, mode: 'relogio', correct: false })
    expect(wrong.after).toBe(wrong.before)
    expect(await listCards(db)).toHaveLength(1)
    // Acertar às pressas não substitui a revisão marcada.
    const [card] = await listCards(db)
    await recordAttempt(db, { ...base, mode: 'relogio' })
    expect(await listCards(db)).toEqual([card])
  })
  it('as rodadas entram no backup, e os da versão 3 continuam válidos', async () => {
    await saveTimedRun(db, run)
    await recordAttempt(db, { ...base, mode: 'relogio' })
    const backup = JSON.parse(JSON.stringify(await createBackup(db, now)))
    const other = await openAppDb(`outro-${n++}`)
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listTimedRuns(other)).toEqual([run])
    delete backup.data.timedRuns
    backup.schemaVersion = 3
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listTimedRuns(other)).toEqual([])
  })
  it('atualiza o banco da versão 3 sem perder dados', async () => {
    const name = `v3-${n++}`
    const old = await openDB(name, 3, {
      upgrade(d) {
        for (const s of ['settings', 'puzzleRating', 'chesscomCache', 'safety']) d.createObjectStore(s)
        d.createObjectStore('attempts', { autoIncrement: true })
        for (const s of ['reviewCards', 'lessonProgress']) d.createObjectStore(s, { keyPath: 'id' })
        d.createObjectStore('dailySessions', { keyPath: 'day' })
      },
    })
    await old.put('dailySessions', closeBlock(newSession(now), 'aula', now))
    old.close()
    const upgraded = await openAppDb(name)
    expect(await listSessions(upgraded)).toHaveLength(1)
    expect(await listTimedRuns(upgraded)).toEqual([])
  })
})

describe('problemas das próprias partidas', () => {
  const own: Puzzle = { ...puzzle, id: 'p-g1-6', game: { url: 'https://www.chess.com/game/live/1', played: 'h3', at: 5 } }
  it('guarda os problemas e a partida analisada juntos', async () => {
    await saveAnalysedGame(db, 'g1', [own], now)
    await saveAnalysedGame(db, 'g2', [], now)
    expect(await listOwnPuzzles(db)).toEqual([own])
    expect(await listAnalysedGames(db)).toEqual(['g1', 'g2'])
  })
  it('entram na revisão mesmo quando acertados, com prazo maior que o do erro', async () => {
    await ensurePuzzleRating(db, 1045)
    const r = await recordAttempt(db, { ...base, puzzle: own, mode: 'partida' })
    expect(r.after).toBe(r.before)
    const [good] = await listCards(db)
    expect(good).toMatchObject({ id: own.id, source: 'partida' })
    const other = await openAppDb(`outro-${n++}`)
    await recordAttempt(other, { ...base, puzzle: own, mode: 'partida', correct: false })
    expect(good!.dueAt).toBeGreaterThan((await listCards(other))[0]!.dueAt)
  })
  it('entram no backup; endereço que não é do chess.com é recusado', async () => {
    await saveAnalysedGame(db, 'g1', [own], now)
    await recordAttempt(db, { ...base, puzzle: own, mode: 'partida' })
    const backup = JSON.parse(JSON.stringify(await createBackup(db, now)))
    const other = await openAppDb(`outro-${n++}`)
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listOwnPuzzles(other)).toEqual([own])
    expect(await listAnalysedGames(other)).toEqual(['g1'])
    backup.data.ownPuzzles[0].game.url = 'javascript:alert(1)'
    expect(() => parseBackup(JSON.stringify(backup))).toThrow(/backup/)
    delete backup.data.ownPuzzles
    delete backup.data.analysedGames
    backup.schemaVersion = 4
    await importBackup(other, parseBackup(JSON.stringify(backup)))
    expect(await listOwnPuzzles(other)).toEqual([])
  })
  it('atualiza o banco da versão 4 sem perder dados', async () => {
    const name = `v4-${n++}`
    const old = await openDB(name, 4, {
      upgrade(d) {
        for (const s of ['settings', 'puzzleRating', 'chesscomCache', 'safety']) d.createObjectStore(s)
        for (const s of ['attempts', 'timedRuns']) d.createObjectStore(s, { autoIncrement: true })
        for (const s of ['reviewCards', 'lessonProgress']) d.createObjectStore(s, { keyPath: 'id' })
        d.createObjectStore('dailySessions', { keyPath: 'day' })
      },
    })
    await old.add('timedRuns', { at: 1, minutes: 3, score: 4, mistakes: 3, end: 'erros' })
    old.close()
    const upgraded = await openAppDb(name)
    expect(await listTimedRuns(upgraded)).toHaveLength(1)
    expect(await listOwnPuzzles(upgraded)).toEqual([])
  })
})
