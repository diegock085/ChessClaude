import { useCallback } from 'react'
import type { SoundName } from '@/core/sound/move-sound'
import { playSound } from '@/services/sound/player'
import { useAppData } from '@/state/app-context'

/** Toca um som, se a opção estiver ligada em Ajustes. */
export function useSound(): (name: SoundName) => void {
  const { sound } = useAppData().settings
  return useCallback((name) => {
    if (sound) playSound(name)
  }, [sound])
}
