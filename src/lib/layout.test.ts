import { describe, expect, it } from 'vitest'
import { layout, MAX_CANVAS_PIXELS } from './layout'

const size = (width: number, height: number) => ({ width, height })

describe('layout', () => {
  it('scales a retina screenshot down to the width of the design', () => {
    expect(layout(size(1200, 860), size(2400, 1720), { x: 0, y: 0 })).toEqual({
      width: 1200,
      height: 860,
      before: { x: 0, y: 0, width: 1200, height: 860 },
      after: { x: 0, y: 0, width: 1200, height: 860 },
      overlap: { x: 0, y: 0, width: 1200, height: 860 },
      ratio: 2,
      heightGap: 0,
      reduced: false,
    })
  })

  it('compares the common height and reports the gap', () => {
    expect(layout(size(1000, 900), size(1000, 1000), { x: 0, y: 0 })).toMatchObject({ height: 900, heightGap: 100 })
  })

  it('leaves out the strip uncovered by a shift', () => {
    const fit = layout(size(100, 100), size(100, 100), { x: 10, y: -20 })
    expect(fit.after).toEqual({ x: 10, y: -20, width: 100, height: 100 })
    expect(fit.overlap).toEqual({ x: 10, y: 0, width: 90, height: 80 })
  })

  it('uses the rest of a taller page when it is moved up', () => {
    expect(layout(size(100, 100), size(100, 150), { x: 0, y: -20 }).overlap).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    })
  })

  it('has an empty overlap when the page is moved out of sight', () => {
    expect(layout(size(100, 100), size(100, 100), { x: 500, y: 0 }).overlap).toMatchObject({ width: 0 })
  })

  it('reduces images that are too large for a browser canvas', () => {
    const fit = layout(size(2880, 20000), size(2880, 20000), { x: 0, y: 0 })
    expect(fit.reduced).toBe(true)
    expect(fit.width * fit.height).toBeLessThanOrEqual(MAX_CANVAS_PIXELS)
    expect(fit.width / fit.height).toBeCloseTo(2880 / 20000, 2)
  })
})
