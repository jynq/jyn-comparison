import { describe, expect, it } from 'vitest'
import { compare, groupRegions, MAX_REGIONS, type Rect } from './compare'

const W = 200
const H = 120
type Rgb = [number, number, number]

function image(fill: Rgb = [255, 255, 255], w = W, h = H) {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < data.length; i += 4) data.set([...fill, 255], i)
  return data
}

function paint(data: Uint8ClampedArray, { x, y, w, h }: Rect, color: Rgb, width = W) {
  for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) data.set([...color, 255], (py * width + px) * 4)
  return data
}

const all: Rect = { x: 0, y: 0, w: W, h: H }
const run = (a: Uint8ClampedArray, b: Uint8ClampedArray, sensitivity = 30, overlap = all) =>
  compare({ a, b, w: W, h: H, overlap }, sensitivity)

describe('compare', () => {
  it('finds nothing in identical images', () => {
    expect(run(image(), image())).toMatchObject({ score: 1, regions: [], total: 0 })
  })

  it('reports the exact position and size of a changed block', () => {
    const block = { x: 40, y: 30, w: 30, h: 20 }
    const result = run(image(), paint(image(), block, [0, 0, 0]))
    expect(result.regions).toEqual([{ id: 1, ...block, pixels: 600 }])
    expect(result.score).toBeCloseTo(1 - 600 / (W * H))
  })

  it('finds a faint change that fills an area', () => {
    const block = { x: 40, y: 30, w: 30, h: 20 }
    const a = paint(image(), block, [156, 183, 217])
    const b = paint(image(), block, [171, 195, 224])
    expect(run(a, b).regions).toMatchObject([block])
  })

  it('ignores the same faint change in lines as thin as letters', () => {
    const a = image()
    const b = image()
    for (let x = 40; x < 100; x += 6) {
      paint(a, { x, y: 30, w: 2, h: 12 }, [156, 183, 217])
      paint(b, { x, y: 30, w: 2, h: 12 }, [171, 195, 224])
    }
    expect(run(a, b).regions).toEqual([])
  })

  it('finds more when the sensitivity grows', () => {
    const block = { x: 40, y: 30, w: 30, h: 20 }
    const b = paint(image(), block, [253, 253, 253])
    expect(run(image(), b, 0).total).toBe(0)
    expect(run(image(), b, 100).total).toBe(1)
  })

  it('leaves out the area that only one image covers', () => {
    const b = paint(image(), { x: 0, y: 100, w: W, h: 20 }, [0, 0, 0])
    const result = run(image(), b, 30, { x: 0, y: 0, w: W, h: 100 })
    expect(result).toMatchObject({ score: 1, total: 0 })
  })

  it('does not let the ignored area hide the score of the rest', () => {
    const b = paint(image(), { x: 0, y: 0, w: W, h: 50 }, [0, 0, 0])
    expect(run(image(), b, 30, { x: 0, y: 0, w: W, h: 100 }).score).toBeCloseTo(0.5)
  })
})

describe('groupRegions', () => {
  const mask = (rects: Rect[], w = W, h = H) => {
    const data = new Uint8ClampedArray(w * h * 4)
    rects.forEach((r) => paint(data, r, [255, 0, 0], w))
    return data
  }

  it('returns nothing for an empty mask', () => {
    expect(groupRegions(mask([]), W, H)).toEqual({ regions: [], total: 0 })
  })

  it('joins close patches and keeps distant ones apart', () => {
    const near = { x: 24, y: 8, w: 6, h: 6 }
    const { regions } = groupRegions(mask([{ x: 8, y: 8, w: 6, h: 6 }, near, { x: 120, y: 8, w: 6, h: 6 }]), W, H)
    expect(regions).toEqual([
      { id: 1, x: 8, y: 8, w: 22, h: 6, pixels: 72 },
      { id: 2, x: 120, y: 8, w: 6, h: 6, pixels: 36 },
    ])
  })

  it('handles patches that touch the edge of the image', () => {
    const corner = { x: W - 5, y: H - 5, w: 5, h: 5 }
    expect(groupRegions(mask([corner]), W, H).regions).toMatchObject([corner])
    const odd = { x: 98, y: 58, w: 5, h: 5 }
    expect(groupRegions(mask([odd], 103, 63), 103, 63).regions).toMatchObject([odd])
  })

  it('drops specks', () => {
    expect(groupRegions(mask([{ x: 50, y: 50, w: 3, h: 2 }]), W, H).total).toBe(0)
  })

  it('numbers regions from top to bottom, then left to right', () => {
    const { regions } = groupRegions(
      mask([
        { x: 10, y: 90, w: 5, h: 5 },
        { x: 150, y: 10, w: 5, h: 5 },
        { x: 10, y: 10, w: 5, h: 5 },
      ]),
      W,
      H,
    )
    expect(regions.map(({ id, x, y }) => [id, x, y])).toEqual([
      [1, 10, 10],
      [2, 150, 10],
      [3, 10, 90],
    ])
  })

  it('keeps the largest regions when there are too many', () => {
    const rects: Rect[] = []
    for (let i = 0; i < MAX_REGIONS + 20; i++) {
      const side = i < 20 ? 4 : 5
      rects.push({ x: (i % 20) * 40, y: Math.floor(i / 20) * 40, w: side, h: side })
    }
    const { regions, total } = groupRegions(mask(rects, 800, 400), 800, 400)
    expect(total).toBe(MAX_REGIONS + 20)
    expect(regions).toHaveLength(MAX_REGIONS)
    expect(regions.every((r) => r.w === 5)).toBe(true)
    expect(regions.map((r) => r.id)).toEqual(regions.map((_, i) => i + 1))
  })
})
