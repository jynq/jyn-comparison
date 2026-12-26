import type { Comparison, Pixels, Rect } from '../engine/compare'
import type { Request, Response } from '../engine/worker'
import { layout, type Layout, type Shift } from './layout'
import { getContext, makeCanvas, type Picture } from './pictures'
import { scaleDown } from './scaleDown'

type Images = { before: Picture; after: Picture; shift: Shift }
export type Job = Images & { sensitivity: number }
export type Result = Omit<Comparison, 'mask'> & {
  before: HTMLCanvasElement
  after: HTMLCanvasElement
  mask: HTMLCanvasElement
  layout: Layout
}
type Prepared = {
  images: Images
  layout: Layout
  canvases: Pick<Result, 'before' | 'after'>
}

export function createComparer() {
  const worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' })
  let prepared: Prepared | null = null

  const ask = (request: Request) =>
    new Promise<Comparison>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<Response>) =>
        data.ok ? resolve(data.result) : reject(new Error('Comparison failed'))
      worker.onerror = () => reject(new Error('Worker failed'))
      worker.postMessage(request, request.pixels ? [request.pixels.before.buffer, request.pixels.after.buffer] : [])
    })

  return {
    async run({ sensitivity, ...images }: Job): Promise<Result> {
      let pixels: Pixels | null = null
      if (!prepared || !sameImages(prepared.images, images)) {
        prepared = null
        const fresh = prepare(images)
        pixels = fresh.pixels
        prepared = fresh.prepared
      }
      const { layout: fit, canvases } = prepared
      try {
        const { mask, ...found } = await ask({ pixels, sensitivity })
        const maskCanvas = makeCanvas(fit.width, fit.height)
        getContext(maskCanvas).putImageData(new ImageData(mask, fit.width, fit.height), 0, 0)
        return { ...canvases, mask: maskCanvas, layout: fit, ...found }
      } catch (error) {
        prepared = null
        throw error
      }
    },
    close: () => worker.terminate(),
  }
}

const sameImages = (first: Images, second: Images) =>
  first.before === second.before &&
  first.after === second.after &&
  first.shift.x === second.shift.x &&
  first.shift.y === second.shift.y

function prepare(images: Images): { pixels: Pixels; prepared: Prepared } {
  const fit = layout(images.before, images.after, images.shift)
  const { width, height, overlap } = fit
  const draw = (picture: Picture, place: Rect) => {
    const canvas = makeCanvas(width, height)
    const context = getContext(canvas, { willReadFrequently: true })
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    if (picture.width === place.width) context.drawImage(picture.source, place.x, place.y)
    else drawScaled(context, picture, place)
    return { canvas, data: context.getImageData(0, 0, width, height).data }
  }
  const before = draw(images.before, fit.before)
  const after = draw(images.after, fit.after)
  return {
    pixels: { before: before.data, after: after.data, width, height, overlap },
    prepared: { images, layout: fit, canvases: { before: before.canvas, after: after.canvas } },
  }
}

function drawScaled(context: CanvasRenderingContext2D, picture: Picture, place: Rect) {
  const top = Math.max(0, -place.y)
  const bottom = Math.min(place.height, context.canvas.height - place.y)
  if (bottom <= top) return
  const data = scaleDown(picture, place.width, { top, height: bottom - top }, (rows) => {
    const strip = getContext(makeCanvas(picture.width, rows.height), { willReadFrequently: true })
    strip.fillStyle = '#fff'
    strip.fillRect(0, 0, picture.width, rows.height)
    strip.drawImage(picture.source, 0, -rows.top)
    return strip.getImageData(0, 0, picture.width, rows.height).data
  })
  context.putImageData(new ImageData(data, place.width, bottom - top), place.x, place.y + top)
}
