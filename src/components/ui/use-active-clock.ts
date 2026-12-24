'use client'

import { useEffect, useRef } from 'react'

const TICK = 5_000
/** Sem toque, tecla ou mouse por esse tempo, o relógio para. */
const IDLE = 120_000
const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'scroll'] as const

/** Conta só o tempo com a página visível e alguém usando. Informa os segundos a cada batida. */
export function useActiveClock(onTick: (seconds: number) => void) {
  const callback = useRef(onTick)
  useEffect(() => {
    callback.current = onTick
  }, [onTick])

  useEffect(() => {
    let last = Date.now()
    let active = last
    const touch = () => { active = Date.now() }
    const timer = setInterval(() => {
      const now = Date.now()
      // O navegador congela o relógio com a tela apagada; o limite evita contar esse tempo.
      const elapsed = Math.min(now - last, TICK * 2)
      last = now
      if (document.visibilityState === 'visible' && now - active < IDLE) callback.current(Math.round(elapsed / 1000))
    }, TICK)
    for (const type of ACTIVITY) window.addEventListener(type, touch, { passive: true })
    return () => {
      clearInterval(timer)
      for (const type of ACTIVITY) window.removeEventListener(type, touch)
    }
  }, [])
}
