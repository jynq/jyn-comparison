import { diffPixels, type Region } from './diff'

export type Picture = { name: string; canvas: HTMLCanvasElement }
export type Result = {
  w: number
  h: number
  a: HTMLCanvasElement
  b: HTMLCanvasElement
  mask: HTMLCanvasElement
  regions: Region[]
  score: number
  ms: number
  notes: string[]
}

export const makeCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

export async function readFile(file: File): Promise<Picture> {
  const bmp = await createImageBitmap(file)
  const canvas = makeCanvas(bmp.width, bmp.height)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0)
  return { name: file.name, canvas }
}

export const toThreshold = (sensitivity: number) => 0.4 * Math.pow(0.02, sensitivity / 100)

export function compare(before: Picture, after: Picture, sensitivity: number, dx: number, dy: number): Result {
  const t = performance.now()
  const w = Math.min(before.canvas.width, after.canvas.width)
  const fit = (p: Picture) => Math.round((p.canvas.height * w) / p.canvas.width)
  const ha = fit(before)
  const hb = fit(after)
  const h = Math.min(ha, hb)
  const place = (p: Picture, height: number, x: number, y: number, under?: HTMLCanvasElement) => {
    const c = makeCanvas(w, h)
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    if (under) ctx.drawImage(under, 0, 0)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(p.canvas, x, y, w, height)
    return { c, data: ctx.getImageData(0, 0, w, h) }
  }
  const a = place(before, ha, 0, 0)
  const b = place(after, hb, dx, dy, a.c)
  const mask = new ImageData(w, h)
  const { count, regions } = diffPixels(a.data.data, b.data.data, mask.data, w, h, toThreshold(sensitivity))
  const maskCanvas = makeCanvas(w, h)
  maskCanvas.getContext('2d')!.putImageData(mask, 0, 0)

  const notes: string[] = []
  const ratio = after.canvas.width / before.canvas.width
  if (ratio !== 1) {
    const [name, r] = ratio > 1 ? [after.name, ratio] : [before.name, 1 / ratio]
    notes.push(`${name} jest ${r.toLocaleString('pl', { maximumFractionDigits: 2 })}× szerszy, więc go zmniejszyłem.`)
  }
  if (ha !== hb) notes.push(`Wysokości różnią się o ${Math.abs(ha - hb)} px. Porównuję wspólną część.`)
  return {
    w,
    h,
    a: a.c,
    b: b.c,
    mask: maskCanvas,
    regions,
    score: 1 - count / (w * h),
    ms: performance.now() - t,
    notes,
  }
}

export function download(result: Result) {
  const c = makeCanvas(result.w, result.h)
  const ctx = c.getContext('2d')!
  ctx.drawImage(result.b, 0, 0)
  ctx.font = '700 14px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const r of result.regions) {
    ctx.strokeStyle = '#d6185f'
    ctx.lineWidth = 2
    ctx.strokeRect(r.x - 5, r.y - 5, r.w + 10, r.h + 10)
    const x = Math.max(12, r.x - 5)
    const y = Math.max(12, r.y - 5)
    ctx.fillStyle = '#d6185f'
    ctx.beginPath()
    ctx.arc(x, y, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillText(String(r.id), x, y + 1)
  }
  c.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'roznice.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
}
