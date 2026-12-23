'use client'

import { useEffect, useRef, useState } from 'react'
import { localDay } from '@/core/stats/day'
import {
  type Backup, BackupError, createBackup, hasSafetyCopy, importBackup, readBackupFile, restoreSafetyCopy,
} from '@/services/storage/backup'
import { saveSettings } from '@/services/storage/repo'
import { useAppData } from '@/state/app-context'

const dateText = (ms: number) => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** No celular abre a folha de compartilhamento; no computador, baixa o arquivo. */
async function deliver(file: File): Promise<void> {
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] })
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function BackupSection() {
  const { db, settings, refresh } = useAppData()
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [canUndo, setCanUndo] = useState(false)
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    hasSafetyCopy(db).then(setCanUndo, () => setCanUndo(false))
  }, [db])

  async function run(task: () => Promise<string | null>) {
    try {
      const text = await task()
      setNote(text ? { text, error: false } : null)
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return
      if (!(cause instanceof BackupError)) console.error('Falha no backup', cause)
      setNote({ text: cause instanceof BackupError ? cause.message : 'Não funcionou. Recarregue a página e tente de novo.', error: true })
    }
  }

  const exportFile = () =>
    run(async () => {
      const now = new Date()
      const text = JSON.stringify(await createBackup(db, now))
      await deliver(new File([text], `treino-xadrez-${localDay(now)}.json`, { type: 'application/json' }))
      await saveSettings(db, { lastBackupAt: now.getTime() })
      await refresh()
      return 'Backup exportado.'
    })

  const choose = (file: File | undefined) =>
    run(async () => {
      setPending(null)
      if (file) setPending(await readBackupFile(file))
      return null
    })

  const replace = (backup: Backup) =>
    run(async () => {
      await importBackup(db, backup)
      setPending(null)
      setCanUndo(true)
      await refresh()
      return 'Backup importado.'
    })

  const undo = () =>
    run(async () => {
      await restoreSafetyCopy(db)
      setCanUndo(false)
      await refresh()
      return 'Os dados anteriores voltaram.'
    })

  return (
    <section className="mt-12">
      <h2 className="text-3xl">Backup</h2>
      <p className="mt-2 text-osso-fosco">
        Seu progresso fica só neste aparelho. Exporte um arquivo para guardar ou para passar a outro aparelho.{' '}
        {settings.lastBackupAt ? `Último backup: ${dateText(settings.lastBackupAt)}.` : 'Você ainda não exportou nenhum.'}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="botao botao-principal" onClick={exportFile}>Exportar backup</button>
        <button type="button" className="botao botao-discreto" onClick={() => input.current?.click()}>Importar backup</button>
        {canUndo && <button type="button" className="botao botao-discreto" onClick={undo}>Desfazer importação</button>}
        <input
          ref={input} type="file" accept="application/json,.json" className="hidden" aria-label="Arquivo de backup"
          onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = '' }}
        />
      </div>
      {pending && (
        <div className="mt-5 border-l-4 border-buxo pl-4">
          <h3 className="text-2xl">Substituir os dados deste aparelho?</h3>
          <p className="mt-1">
            O arquivo é de {dateText(pending.exportedAt)}, com {count(pending.data.attempts.length, 'tentativa')} e{' '}
            {count(pending.data.reviewCards.length, 'erro')} na revisão. Nada é mesclado.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="botao botao-principal" onClick={() => replace(pending)}>Substituir meus dados</button>
            <button type="button" className="botao botao-discreto" onClick={() => setPending(null)}>Cancelar</button>
          </div>
        </div>
      )}
      <p aria-live="polite" className={`mt-3 ${note?.error ? 'text-erro' : 'text-certo'}`}>{note?.text}</p>
    </section>
  )
}
