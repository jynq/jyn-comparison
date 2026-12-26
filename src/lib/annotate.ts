import type { Result } from './comparer'
import { getContext, makeCanvas } from './pictures'

const COLOR = '#d6185f'
const FRAME_GAP = 5
const BADGE_RADIUS = 12
const BADGE_OVERLAP = 4

export async function annotate({ after, regions }: Pick<Result, 'after' | 'regions'>): Promise<Blob> {
  const canvas = makeCanvas(after.width, after.height)
  const context = getContext(canvas)
  context.drawImage(after, 0, 0)
  context.font = '700 13px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineWidth = 2
  const badgeCenter = (edge: number) => Math.max(BADGE_RADIUS + 1, edge - FRAME_GAP - BADGE_RADIUS + BADGE_OVERLAP)
  for (const region of regions) {
    context.strokeStyle = COLOR
    context.strokeRect(
      region.x - FRAME_GAP,
      region.y - FRAME_GAP,
      region.width + 2 * FRAME_GAP,
      region.height + 2 * FRAME_GAP,
    )
    const x = badgeCenter(region.x)
    const y = badgeCenter(region.y)
    context.beginPath()
    context.arc(x, y, BADGE_RADIUS, 0, Math.PI * 2)
    context.fillStyle = COLOR
    context.fill()
    context.strokeStyle = '#fff'
    context.stroke()
    context.fillStyle = '#fff'
    context.fillText(String(region.id), x, y + 1)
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
