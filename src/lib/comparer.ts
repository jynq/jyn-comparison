import type { Pixels, Region } from '../engine/compare'
import type { Request, Response } from '../engine/worker'
import { layout, type Layout } from './layout'
import { makeCanvas, type Picture } from './pictures'

export type Job = { before: Picture; after: Picture; dx: number; dy: number; sensitivity: number }
export type Result = {
  before: HTMLCanvasElement
  after: HTMLCanvasElement
  mask: HTMLCanvasElement
  layout: Layout
  regions: Region[]
  total: number
  score: number
}
type Prepared = Pick<Job, 'before' | 'after' | 'dx' | 'dy'> & {
  layout: Layout
  canvases: Pick<Result, 'before' | 'after'>
}

export function createComparer() {
  const worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' })
  let prepared: Prepared | null = null

  const ask = (request: Request) =>
    new Promise<Extract<Response, { ok: true }>['result']>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<Response>) =>
        data.ok ? resolve(data.result) : reject(new Error('Comparison failed'))
      worker.onerror = () => reject(new Error('Worker failed'))
      worker.postMessage(request, request.pixels ? [request.pixels.a.buffer, request.pixels.b.buffer] : [])
    })

  return {
    async run({ sensitivity, ...images }: Job): Promise<Result> {
      let pixels: Pixels | null = null
      if (!prepared || !sameImages(prepared, images)) {
        prepared = null
        const fresh = prepare(images)
        pixels = fresh.pixels
        prepared = fresh.prepared
      }
      const { layout: fit, canvases } = prepared
      try {
        const { mask, ...found } = await ask({ pixels, sensitivity })
        const maskCanvas = makeCanvas(fit.w, fit.h)
        context(maskCanvas).putImageData(new ImageData(mask, fit.w, fit.h), 0, 0)
        return { ...canvases, mask: maskCanvas, layout: fit, ...found }
      } catch (error) {
        prepared = null
        throw error
      }
    },
    close: () => worker.terminate(),
  }
}

const sameImages = (p: Prepared, job: Omit<Job, 'sensitivity'>) =>
  p.before === job.before && p.after === job.after && p.dx === job.dx && p.dy === job.dy

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is not available')
  return ctx
}

function prepare(images: Omit<Job, 'sensitivity'>): { pixels: Pixels; prepared: Prepared } {
  const fit = layout(images.before, images.after, images.dx, images.dy)
  const { w, h, overlap } = fit
  const draw = (picture: Picture, at: Layout['a']) => {
    const canvas = makeCanvas(w, h)
    const ctx = context(canvas)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    // Safari sharpens at 'high' quality, which marks every letter as a difference.
    ctx.imageSmoothingQuality = 'medium'
    ctx.drawImage(picture.source, at.x, at.y, at.w, at.h)
    return { canvas, data: ctx.getImageData(0, 0, w, h).data }
  }
  const before = draw(images.before, fit.a)
  const after = draw(images.after, fit.b)
  return {
    pixels: { a: before.data, b: after.data, w, h, overlap },
    prepared: { ...images, layout: fit, canvases: { before: before.canvas, after: after.canvas } },
  }
}
