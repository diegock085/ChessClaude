'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ERROR_TEXT } from '@/services/chesscom/client'
import { playSound } from '@/services/sound/player'
import { resetPuzzleRating, saveSettings } from '@/services/storage/repo'
import { useAppData } from '@/state/app-context'
import { BackupSection } from './backup-section'

export function SettingsScreen() {
  return (
    <div className="max-w-2xl px-5 pt-8 md:px-0 md:pt-4">
      <h1 className="text-5xl">Ajustes</h1>
      <ProfileSection />
      <SoundSection />
      <BackupSection />
      <p className="mt-12"><Link className="elo" href="/licencas">Licenças e créditos</Link></p>
    </div>
  )
}

function SoundSection() {
  const { db, settings, refresh } = useAppData()
  const [failed, setFailed] = useState(false)
  /** Escolha ainda sendo gravada, para o seletor responder na hora. */
  const [pending, setPending] = useState<boolean | null>(null)

  async function toggle(sound: boolean) {
    setPending(sound)
    if (sound) playSound('capture')
    try {
      await saveSettings(db, { sound })
      await refresh()
      setFailed(false)
    } catch (cause) {
      console.error('Falha ao salvar a opção de som', cause)
      setFailed(true)
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="mt-12">
      <h2 className="text-3xl">Sons</h2>
      <label className="mt-3 flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-6 accent-buxo" checked={pending ?? settings.sound} onChange={(e) => toggle(e.target.checked)} />
        Sons do tabuleiro
      </label>
      {failed && <p role="alert" className="text-erro">A opção não foi salva. Recarregue a página e tente de novo.</p>}
    </section>
  )
}

const MIN_RAPID = 100
const MAX_RAPID = 3500

function ProfileSection() {
  const { db, settings, rating, refresh, refreshRapid } = useAppData()
  const [username, setUsername] = useState(settings.username)
  const [manual, setManual] = useState(settings.manualRapid?.toString() ?? '')
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const manualRapid = manual.trim() === '' ? null : Number(manual)
    if (manualRapid !== null && !(Number.isInteger(manualRapid) && manualRapid >= MIN_RAPID && manualRapid <= MAX_RAPID)) {
      setNote({ text: `Informe um rating inteiro entre ${MIN_RAPID} e ${MAX_RAPID}.`, error: true })
      return
    }
    setBusy(true)
    try {
      await saveSettings(db, { username: username.trim(), manualRapid })
      const rapid = await refreshRapid()
      const value = manualRapid ?? rapid.rapid
      setNote(
        rapid.error && manualRapid === null
          ? { text: ERROR_TEXT[rapid.error], error: true }
          : { text: value === null ? 'Ajustes salvos.' : `Ajustes salvos. Rapid: ${value}.`, error: false },
      )
    } catch (cause) {
      console.error('Falha ao salvar ajustes', cause)
      setNote({ text: 'Os ajustes não foram salvos. Recarregue a página e tente de novo.', error: true })
    } finally {
      setBusy(false)
    }
  }

  async function recalibrate() {
    setConfirming(false)
    try {
      const rapid = settings.manualRapid ?? (await refreshRapid()).rapid
      const next = await resetPuzzleRating(db, rapid)
      await refresh()
      setNote({ text: `Calibração recomeçada em ${Math.round(next.rating)}.`, error: false })
    } catch (cause) {
      console.error('Falha ao recomeçar a calibração', cause)
      setNote({ text: 'O rating não mudou. Recarregue a página e tente de novo.', error: true })
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-3xl">Nível</h2>
      <form className="mt-4 space-y-4" onSubmit={save}>
        <div>
          <label htmlFor="usuario">Usuário no chess.com</label>
          <input id="usuario" className="campo mt-1" value={username} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <label htmlFor="rapid">Rating rapid informado por você (opcional)</label>
          <input id="rapid" className="campo mt-1" inputMode="numeric" value={manual} aria-describedby="rapid-ajuda"
            onChange={(e) => setManual(e.target.value)} />
          <p id="rapid-ajuda" className="mt-1 text-osso-fosco">Deixe vazio para usar o valor do chess.com.</p>
        </div>
        <button className="botao botao-principal" disabled={busy}>Salvar ajustes</button>
      </form>
      <p aria-live="polite" className={`mt-3 ${note?.error ? 'text-erro' : 'text-certo'}`}>{note?.text}</p>
      <p className="mt-4 text-osso-fosco">
        Seu rating de problemas é {Math.round(rating.rating)}. Recomece a calibração só se os problemas estiverem muito fáceis ou difíceis.
      </p>
      {confirming ? (
        <div className="mt-4 border-l-4 border-buxo pl-4">
          <h3 className="text-2xl">Recomeçar a partir do seu rapid?</h3>
          <p className="mt-1">O rating de problemas atual será perdido. Tentativas e revisões continuam salvas.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="botao botao-principal" onClick={recalibrate}>Recomeçar</button>
            <button type="button" className="botao botao-discreto" onClick={() => setConfirming(false)}>Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" className="botao botao-discreto mt-3" onClick={() => setConfirming(true)}>Recomeçar calibração</button>
      )}
    </section>
  )
}
