import type { Size } from '../engine/compare'

export type Slot = 'before' | 'after'
export type Picture = Size & {
  name: string
  source: HTMLCanvasElement | ImageBitmap
  lossy: boolean
  example: boolean
}
export type Pictures = Record<Slot, Picture | null>

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function getContext(canvas: HTMLCanvasElement, settings?: CanvasRenderingContext2DSettings) {
  const context = canvas.getContext('2d', settings)
  if (!context) throw new Error('Canvas is not available')
  return context
}

export async function readPicture(file: File): Promise<Picture> {
  const source = await createImageBitmap(file)
  const { width, height } = source
  return { name: file.name, source, width, height, lossy: file.type === 'image/jpeg', example: false }
}
