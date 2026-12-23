'use client'

import { useEffect, useState } from 'react'

/** Hora atual, renovada quando o app volta à tela: instalado, ele pode ficar aberto por dias. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const update = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  return now
}
