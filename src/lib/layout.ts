import type { Rect, Size } from '../engine/compare'

export type Shift = { x: number; y: number }
export type Layout = Size & {
  before: Rect
  after: Rect
  overlap: Rect
  ratio: number
  heightGap: number
  reduced: boolean
}

export const MAX_CANVAS_PIXELS = 4096 * 4096

export function layout(before: Size, after: Size, shift: Shift): Layout {
  const heightAt = (size: Size, width: number) => Math.max(1, Math.round((size.height * width) / size.width))
  const narrower = Math.min(before.width, after.width)
  const pixels = narrower * Math.min(heightAt(before, narrower), heightAt(after, narrower))
  const reduced = pixels > MAX_CANVAS_PIXELS
  const width = reduced ? Math.max(1, Math.floor(narrower * Math.sqrt(MAX_CANVAS_PIXELS / pixels)) - 1) : narrower

  const beforeHeight = heightAt(before, width)
  const afterHeight = heightAt(after, width)
  const height = Math.min(beforeHeight, afterHeight)
  const x = Math.max(0, shift.x)
  const y = Math.max(0, shift.y)
  return {
    width,
    height,
    before: { x: 0, y: 0, width, height: beforeHeight },
    after: { ...shift, width, height: afterHeight },
    overlap: {
      x,
      y,
      width: Math.max(0, Math.min(width, shift.x + width) - x),
      height: Math.max(0, Math.min(height, shift.y + afterHeight) - y),
    },
    ratio: after.width / before.width,
    heightGap: Math.abs(beforeHeight - afterHeight),
    reduced,
  }
}
