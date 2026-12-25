import { describe, expect, it } from 'vitest'
import { layout, MAX_PIXELS } from './layout'

const size = (width: number, height: number) => ({ width, height })

describe('layout', () => {
  it('scales a retina screenshot down to the width of the design', () => {
    expect(layout(size(1200, 860), size(2400, 1720), 0, 0)).toEqual({
      w: 1200,
      h: 860,
      a: { x: 0, y: 0, w: 1200, h: 860 },
      b: { x: 0, y: 0, w: 1200, h: 860 },
      overlap: { x: 0, y: 0, w: 1200, h: 860 },
      ratio: 2,
      heightGap: 0,
      reduced: false,
    })
  })

  it('compares the common height and reports the gap', () => {
    expect(layout(size(1000, 900), size(1000, 1000), 0, 0)).toMatchObject({ h: 900, heightGap: 100 })
  })

  it('leaves out the strip uncovered by a shift', () => {
    const fit = layout(size(100, 100), size(100, 100), 10, -20)
    expect(fit.b).toEqual({ x: 10, y: -20, w: 100, h: 100 })
    expect(fit.overlap).toEqual({ x: 10, y: 0, w: 90, h: 80 })
  })

  it('uses the rest of a taller page when it is moved up', () => {
    expect(layout(size(100, 100), size(100, 150), 0, -20).overlap).toEqual({ x: 0, y: 0, w: 100, h: 100 })
  })

  it('has an empty overlap when the page is moved out of sight', () => {
    expect(layout(size(100, 100), size(100, 100), 500, 0).overlap).toMatchObject({ w: 0 })
  })

  it('reduces images that are too large for a browser canvas', () => {
    const fit = layout(size(2880, 20000), size(2880, 20000), 0, 0)
    expect(fit.reduced).toBe(true)
    expect(fit.w * fit.h).toBeLessThanOrEqual(MAX_PIXELS)
    expect(fit.w / fit.h).toBeCloseTo(2880 / 20000, 2)
  })
})
