import type { Language } from '.'
import { messages } from '.'
import type { Region } from '../engine/compare'
import type { Layout } from '../lib/layout'

export function percent(score: number, language: Language) {
  const shown = score === 1 ? 100 : Math.min(99.9, Math.floor(score * 1000) / 10)
  return `${shown.toLocaleString(language, { minimumFractionDigits: 1 })}%`
}

export const size = (region: Region) => `${region.width} × ${region.height} px`
export const position = (region: Region) => `x ${region.x}, y ${region.y}`

export function notes({ ratio, heightGap, reduced }: Layout, lossy: boolean, language: Language) {
  const { notes: text, slots } = messages[language]
  const lines: string[] = []
  if (ratio !== 1) {
    const wider = ratio > 1 ? slots.after : slots.before
    const times = Math.round(Math.max(ratio, 1 / ratio) * 100) / 100
    lines.push(times === 1 ? text.slightlyWider(wider) : text.wider(wider, times.toLocaleString(language)))
  }
  if (heightGap) lines.push(text.heightGap(heightGap))
  if (reduced) lines.push(text.reduced)
  if (lossy) lines.push(text.lossy)
  return lines
}
