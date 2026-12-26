import { describe, expect, it, vi } from 'vitest'
import { scaleDown } from './scaleDown'

function gray(width: number, height: number, shade: (x: number, y: number) => number) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const value = shade(x, y)
      data.set([value, value, value, 255], (y * width + x) * 4)
    }
  const readRows = vi.fn(({ top, height: rows }: { top: number; height: number }) =>
    data.subarray(top * width * 4, (top + rows) * width * 4),
  )
  return { size: { width, height }, readRows }
}

const shades = (data: Uint8ClampedArray) => [...data].filter((_, index) => index % 4 === 0)

describe('scaleDown', () => {
  it('averages the pixels that share one target pixel', () => {
    const { size, readRows } = gray(4, 2, (x, y) => (x < 2 ? 100 : 200) + y * 20)
    const output = scaleDown(size, 2, { top: 0, height: 1 }, readRows)
    expect([...output]).toEqual([110, 110, 110, 255, 210, 210, 210, 255])
  })

  it('weighs pixels that are only partly covered', () => {
    const { size, readRows } = gray(3, 3, (x) => [0, 90, 240][x])
    expect(shades(scaleDown(size, 2, { top: 0, height: 2 }, readRows))).toEqual([30, 190, 30, 190])
  })

  it('returns only the visible rows', () => {
    const { size, readRows } = gray(2, 8, (_, y) => y * 10)
    expect(shades(scaleDown(size, 1, { top: 1, height: 2 }, readRows))).toEqual([25, 45])
  })

  it('keeps the brightness of a last row that is cut in half', () => {
    const { size, readRows } = gray(2, 3, () => 80)
    expect(shades(scaleDown(size, 1, { top: 0, height: 2 }, readRows))).toEqual([80, 80])
  })

  it('reads tall images in strips and joins them without a seam', () => {
    const { size, readRows } = gray(3, 3000, (_, y) => Math.floor(y / 3) % 200)
    const output = shades(scaleDown(size, 1, { top: 0, height: 1000 }, readRows))
    expect(output).toEqual(Array.from({ length: 1000 }, (_, index) => index % 200))
    expect(readRows.mock.calls.length).toBeGreaterThan(1)
  })
})
