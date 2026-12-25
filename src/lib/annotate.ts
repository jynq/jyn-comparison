import type { Result } from './comparer'
import { makeCanvas } from './pictures'

const COLOR = '#d6185f'
const GAP = 5
const DOT = 12

export async function annotate({ after, regions }: Pick<Result, 'after' | 'regions'>): Promise<Blob> {
  const canvas = makeCanvas(after.width, after.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  ctx.drawImage(after, 0, 0)
  ctx.font = '700 13px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 2
  for (const r of regions) {
    ctx.strokeStyle = COLOR
    ctx.strokeRect(r.x - GAP, r.y - GAP, r.w + 2 * GAP, r.h + 2 * GAP)
    const x = Math.max(DOT + 1, r.x - GAP - DOT + 4)
    const y = Math.max(DOT + 1, r.y - GAP - DOT + 4)
    ctx.beginPath()
    ctx.arc(x, y, DOT, 0, Math.PI * 2)
    ctx.fillStyle = COLOR
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillText(String(r.id), x, y + 1)
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Export failed')))),
  )
}

export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
