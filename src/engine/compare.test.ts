import { describe, expect, it } from 'vitest'
import { compare, groupRegions, MAX_REGIONS, type Rect } from './compare'

const WIDTH = 200
const HEIGHT = 120
type Rgb = [number, number, number]

function image(fill: Rgb = [255, 255, 255], width = WIDTH, height = HEIGHT) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let index = 0; index < data.length; index += 4) data.set([...fill, 255], index)
  return data
}

function paint(data: Uint8ClampedArray, rect: Rect, color: Rgb, imageWidth = WIDTH) {
  for (let y = rect.y; y < rect.y + rect.height; y++)
    for (let x = rect.x; x < rect.x + rect.width; x++) data.set([...color, 255], (y * imageWidth + x) * 4)
  return data
}

const all: Rect = { x: 0, y: 0, width: WIDTH, height: HEIGHT }
const run = (before: Uint8ClampedArray, after: Uint8ClampedArray, sensitivity = 30, overlap = all) =>
  compare({ before, after, width: WIDTH, height: HEIGHT, overlap }, sensitivity)

describe('compare', () => {
  it('finds nothing in identical images', () => {
    expect(run(image(), image())).toMatchObject({ score: 1, regions: [], total: 0 })
  })

  it('reports the exact position and size of a changed block', () => {
    const block = { x: 40, y: 30, width: 30, height: 20 }
    const result = run(image(), paint(image(), block, [0, 0, 0]))
    expect(result.regions).toEqual([{ id: 1, ...block, pixels: 600 }])
    expect(result.score).toBeCloseTo(1 - 600 / (WIDTH * HEIGHT))
  })

  it('finds a faint change that fills an area', () => {
    const block = { x: 40, y: 30, width: 30, height: 20 }
    const before = paint(image(), block, [156, 183, 217])
    const after = paint(image(), block, [171, 195, 224])
    expect(run(before, after).regions).toMatchObject([block])
  })

  it('ignores the same faint change in lines as thin as letters', () => {
    const before = image()
    const after = image()
    for (let x = 40; x < 100; x += 6) {
      paint(before, { x, y: 30, width: 2, height: 12 }, [156, 183, 217])
      paint(after, { x, y: 30, width: 2, height: 12 }, [171, 195, 224])
    }
    expect(run(before, after).regions).toEqual([])
  })

  it('finds more when the sensitivity grows', () => {
    const block = { x: 40, y: 30, width: 30, height: 20 }
    const after = paint(image(), block, [253, 253, 253])
    expect(run(image(), after, 0).total).toBe(0)
    expect(run(image(), after, 100).total).toBe(1)
  })

  it('leaves out the area that only one image covers', () => {
    const after = paint(image(), { x: 0, y: 100, width: WIDTH, height: 20 }, [0, 0, 0])
    const result = run(image(), after, 30, { x: 0, y: 0, width: WIDTH, height: 100 })
    expect(result).toMatchObject({ score: 1, total: 0 })
  })

  it('does not let the ignored area hide the score of the rest', () => {
    const after = paint(image(), { x: 0, y: 0, width: WIDTH, height: 50 }, [0, 0, 0])
    expect(run(image(), after, 30, { x: 0, y: 0, width: WIDTH, height: 100 }).score).toBeCloseTo(0.5)
  })
})

describe('groupRegions', () => {
  const mask = (rects: Rect[], width = WIDTH, height = HEIGHT) => {
    const data = new Uint8ClampedArray(width * height * 4)
    rects.forEach((rect) => paint(data, rect, [255, 0, 0], width))
    return data
  }

  it('returns nothing for an empty mask', () => {
    expect(groupRegions(mask([]), WIDTH, HEIGHT)).toEqual({ regions: [], total: 0 })
  })

  it('joins close patches and keeps distant ones apart', () => {
    const near = { x: 24, y: 8, width: 6, height: 6 }
    const { regions } = groupRegions(
      mask([{ x: 8, y: 8, width: 6, height: 6 }, near, { x: 120, y: 8, width: 6, height: 6 }]),
      WIDTH,
      HEIGHT,
    )
    expect(regions).toEqual([
      { id: 1, x: 8, y: 8, width: 22, height: 6, pixels: 72 },
      { id: 2, x: 120, y: 8, width: 6, height: 6, pixels: 36 },
    ])
  })

  it('handles patches that touch the edge of the image', () => {
    const corner = { x: WIDTH - 5, y: HEIGHT - 5, width: 5, height: 5 }
    expect(groupRegions(mask([corner]), WIDTH, HEIGHT).regions).toMatchObject([corner])
    const odd = { x: 98, y: 58, width: 5, height: 5 }
    expect(groupRegions(mask([odd], 103, 63), 103, 63).regions).toMatchObject([odd])
  })

  it('drops specks', () => {
    expect(groupRegions(mask([{ x: 50, y: 50, width: 3, height: 2 }]), WIDTH, HEIGHT).total).toBe(0)
  })

  it('numbers regions from top to bottom, then left to right', () => {
    const { regions } = groupRegions(
      mask([
        { x: 10, y: 90, width: 5, height: 5 },
        { x: 150, y: 10, width: 5, height: 5 },
        { x: 10, y: 10, width: 5, height: 5 },
      ]),
      WIDTH,
      HEIGHT,
    )
    expect(regions.map(({ id, x, y }) => [id, x, y])).toEqual([
      [1, 10, 10],
      [2, 150, 10],
      [3, 10, 90],
    ])
  })

  it('keeps the largest regions when there are too many', () => {
    const rects: Rect[] = []
    for (let index = 0; index < MAX_REGIONS + 20; index++) {
      const side = index < 20 ? 4 : 5
      rects.push({ x: (index % 20) * 40, y: Math.floor(index / 20) * 40, width: side, height: side })
    }
    const { regions, total } = groupRegions(mask(rects, 800, 400), 800, 400)
    expect(total).toBe(MAX_REGIONS + 20)
    expect(regions).toHaveLength(MAX_REGIONS)
    expect(regions.every((region) => region.width === 5)).toBe(true)
    expect(regions.map((region) => region.id)).toEqual(regions.map((_, index) => index + 1))
  })
})
