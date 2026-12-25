import type { Rect } from '../engine/compare'

type Size = { width: number; height: number }
export type Layout = {
  w: number
  h: number
  a: Rect
  b: Rect
  overlap: Rect
  ratio: number
  heightGap: number
  reduced: boolean
}

// Safari on phones refuses canvases above 4096 × 4096 pixels.
export const MAX_PIXELS = 4096 * 4096

export function layout(before: Size, after: Size, dx: number, dy: number): Layout {
  const heightAt = (size: Size, width: number) => Math.max(1, Math.round((size.height * width) / size.width))
  const narrower = Math.min(before.width, after.width)
  const pixels = narrower * Math.min(heightAt(before, narrower), heightAt(after, narrower))
  const reduced = pixels > MAX_PIXELS
  const w = reduced ? Math.max(1, Math.floor(narrower * Math.sqrt(MAX_PIXELS / pixels)) - 1) : narrower

  const ha = heightAt(before, w)
  const hb = heightAt(after, w)
  const h = Math.min(ha, hb)
  const x = Math.max(0, dx)
  const y = Math.max(0, dy)
  return {
    w,
    h,
    a: { x: 0, y: 0, w, h: ha },
    b: { x: dx, y: dy, w, h: hb },
    overlap: { x, y, w: Math.max(0, Math.min(w, dx + w) - x), h: Math.max(0, Math.min(h, dy + hb) - y) },
    ratio: after.width / before.width,
    heightGap: Math.abs(ha - hb),
    reduced,
  }
}
