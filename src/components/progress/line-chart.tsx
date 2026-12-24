'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { DayValue } from '@/core/stats/games'

/** Madeira escurecida até passar na validação de cor para gráficos sobre o feltro. */
export const DATA_COLOR = '#c98f3e'
const HEIGHT = 220
const PAD = { top: 16, right: 44, bottom: 28, left: 44 }
const STEPS = [10, 20, 50, 100, 200, 500, 1000]
const MAX_TICKS = 5
const time = (day: string) => Date.parse(`${day}T12:00:00Z`)
const shortDate = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function scaleY(values: number[]) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = STEPS.find((s) => Math.ceil(high / s) - Math.floor(low / s) < MAX_TICKS) ?? 1000
  const min = Math.floor(low / step) * step
  const max = Math.max(Math.ceil(high / step) * step, min + step)
  return { min, max, ticks: Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step) }
}

/** Uma série ao longo dos dias, com leitura por mouse, toque, teclado e tabela. */
export function LineChart({ points, label }: { points: DayValue[]; label: string }) {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const hintId = useId()

  useEffect(() => {
    if (!frame.current) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width))
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [])

  const first = points[0]
  const last = points.at(-1)
  if (!first || !last) return null
  const { min, max, ticks } = scaleY(points.map((p) => p.value))
  const start = time(first.day)
  const span = Math.max(1, time(last.day) - start)
  const x = (p: DayValue) => PAD.left + ((time(p.day) - start) / span) * (width - PAD.left - PAD.right)
  const y = (value: number) => HEIGHT - PAD.bottom - ((value - min) / (max - min)) * (HEIGHT - PAD.top - PAD.bottom)
  // A troca de lista pode deixar uma seleção antiga fora dela.
  const active = selected === null ? undefined : points[selected]

  function select(clientX: number) {
    const left = frame.current?.getBoundingClientRect().left ?? 0
    const distance = (p: DayValue) => Math.abs(x(p) - (clientX - left))
    setSelected(points.reduce((best, p, i) => (distance(p) < distance(points[best]!) ? i : best), 0))
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (e.key === 'Escape') setSelected(null)
    if (!move) return
    e.preventDefault()
    setSelected((i) => Math.min(points.length - 1, Math.max(0, (i ?? points.length) + move)))
  }

  return (
    <div>
      <div ref={frame} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width} height={HEIGHT} role="img" tabIndex={0} className="block touch-pan-y"
            aria-label={`${label}: de ${first.value} em ${fullDate.format(time(first.day))} a ${last.value} em ${fullDate.format(time(last.day))}`}
            aria-describedby={hintId}
            onPointerMove={(e) => select(e.clientX)} onPointerDown={(e) => select(e.clientX)}
            onPointerLeave={() => setSelected(null)} onBlur={() => setSelected(null)} onKeyDown={onKeyDown}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} stroke="var(--color-feltro-linha)" />
                <text x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" fontSize={14} fill="var(--color-osso-fosco)">{tick}</text>
              </g>
            ))}
            <text x={PAD.left} y={HEIGHT - 6} fontSize={14} fill="var(--color-osso-fosco)">{shortDate.format(start)}</text>
            <text x={width - PAD.right} y={HEIGHT - 6} textAnchor="end" fontSize={14} fill="var(--color-osso-fosco)">{shortDate.format(time(last.day))}</text>
            <polyline points={points.map((p) => `${x(p)},${y(p.value)}`).join(' ')} fill="none" stroke={DATA_COLOR} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x(last)} cy={y(last.value)} r={4.5} fill={DATA_COLOR} stroke="var(--color-feltro)" strokeWidth={2} />
            <text x={x(last) + 9} y={y(last.value)} dy="0.32em" fontSize={16} fontWeight={700} fill="var(--color-osso)">{last.value}</text>
            {active && (
              <>
                <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-osso-fosco)" />
                <circle cx={x(active)} cy={y(active.value)} r={5} fill={DATA_COLOR} stroke="var(--color-feltro)" strokeWidth={2} />
              </>
            )}
          </svg>
        )}
        {active && (
          <p
            className="pointer-events-none absolute top-0 bg-feltro-fundo px-3 py-1 text-base whitespace-nowrap"
            style={x(active) > width / 2 ? { right: width - x(active) + 10 } : { left: x(active) + 10 }}
          >
            <strong>{active.value}</strong> <span className="text-osso-fosco">{fullDate.format(time(active.day))}</span>
          </p>
        )}
      </div>
      <p id={hintId} className="sr-only">Use as setas para percorrer os dias.</p>
      <p aria-live="polite" className="sr-only">{active && `${fullDate.format(time(active.day))}: ${active.value}`}</p>
      <details className="mt-2">
        <summary className="inline-flex min-h-11 items-center text-osso-fosco">Ver em tabela</summary>
        <div className="max-h-72 max-w-sm overflow-y-auto">
          <table className="w-full text-left">
            <thead><tr><th scope="col">Dia</th><th scope="col" className="pr-3 text-right">Rating</th></tr></thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.day} className="border-t border-feltro-linha">
                  <td className="py-1">{fullDate.format(time(p.day))}</td>
                  <td className="py-1 pr-3 text-right lining-nums tabular-nums">{p.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
