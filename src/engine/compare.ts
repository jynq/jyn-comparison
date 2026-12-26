import pixelmatch from 'pixelmatch'

export type Size = { width: number; height: number }
export type Rect = Size & { x: number; y: number }
export type Region = Rect & { id: number; pixels: number }
export type Pixels = Size & {
  before: Uint8ClampedArray
  after: Uint8ClampedArray
  overlap: Rect
}
export type Comparison = {
  mask: Uint8ClampedArray<ArrayBuffer>
  regions: Region[]
  total: number
  score: number
}

export const MAX_REGIONS = 100
const MASK_COLOR: [number, number, number] = [214, 24, 95]
const FAINT_THRESHOLD_RATIO = 0.15
const SOLID_PATCH_SIDE = 4
const CELL_SIDE = 8
const JOIN_DISTANCE_IN_CELLS = 2
const MIN_REGION_PIXELS = 12

const toThreshold = (sensitivity: number) => 0.4 * Math.pow(0.02, sensitivity / 100)

export function compare({ before, after, width, height, overlap }: Pixels, sensitivity: number): Comparison {
  const ignoreMask = maskOutside(overlap, width, height)
  const match = (threshold: number) => {
    const output = new Uint8ClampedArray(width * height * 4)
    pixelmatch(before, after, output, width, height, { threshold, diffMask: true, diffColor: MASK_COLOR, ignoreMask })
    return output
  }
  const threshold = toThreshold(sensitivity)
  const mask = match(threshold)
  addSolidPatches(mask, match(threshold * FAINT_THRESHOLD_RATIO), width, height)

  let changed = 0
  for (const pixel of new Uint32Array(mask.buffer)) if (pixel) changed++
  const area = overlap.width * overlap.height
  return { mask, ...groupRegions(mask, width, height), score: area ? 1 - changed / area : 0 }
}

function maskOutside(overlap: Rect, width: number, height: number) {
  if (overlap.width === width && overlap.height === height) return undefined
  const ignored = new Uint8Array(width * height).fill(1)
  for (let y = overlap.y; y < overlap.y + overlap.height; y++)
    ignored.fill(0, y * width + overlap.x, y * width + overlap.x + overlap.width)
  return ignored
}

function addSolidPatches(mask: Uint8ClampedArray, faintMask: Uint8ClampedArray, width: number, height: number) {
  const output = new Uint32Array(mask.buffer)
  const faint = new Uint32Array(faintMask.buffer)
  const columnRuns = new Uint8Array(width)
  for (let y = 0; y < height; y++) {
    let fullColumns = 0
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      columnRuns[x] = faint[index] ? Math.min(SOLID_PATCH_SIDE, columnRuns[x] + 1) : 0
      fullColumns = columnRuns[x] === SOLID_PATCH_SIDE ? fullColumns + 1 : 0
      if (fullColumns < SOLID_PATCH_SIDE) continue
      for (let rowsUp = 0; rowsUp < SOLID_PATCH_SIDE; rowsUp++) {
        const end = index - rowsUp * width + 1
        output.fill(faint[index], end - SOLID_PATCH_SIDE, end)
      }
    }
  }
}

export function groupRegions(
  mask: Uint8ClampedArray,
  width: number,
  height: number,
): { regions: Region[]; total: number } {
  const marked = new Uint32Array(mask.buffer, mask.byteOffset, width * height)
  const columns = Math.ceil(width / CELL_SIDE)
  const rows = Math.ceil(height / CELL_SIDE)
  const cells = new Uint32Array(columns * rows)
  for (let y = 0; y < height; y++) {
    const rowStart = Math.floor(y / CELL_SIDE) * columns
    for (let x = 0; x < width; x++) if (marked[y * width + x]) cells[rowStart + Math.floor(x / CELL_SIDE)]++
  }

  const seen = new Uint8Array(cells.length)
  const found: Omit<Region, 'id'>[] = []
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start] || seen[start]) continue
    seen[start] = 1
    const pending = [start]
    let [left, top, right, bottom, pixels] = [width, height, 0, 0, 0]
    for (let cell = pending.pop(); cell !== undefined; cell = pending.pop()) {
      const column = cell % columns
      const row = Math.floor(cell / columns)
      pixels += cells[cell]
      for (let y = row * CELL_SIDE; y < Math.min(height, (row + 1) * CELL_SIDE); y++)
        for (let x = column * CELL_SIDE; x < Math.min(width, (column + 1) * CELL_SIDE); x++) {
          if (!marked[y * width + x]) continue
          left = Math.min(left, x)
          top = Math.min(top, y)
          right = Math.max(right, x)
          bottom = Math.max(bottom, y)
        }
      const lastRow = Math.min(rows - 1, row + JOIN_DISTANCE_IN_CELLS)
      const lastColumn = Math.min(columns - 1, column + JOIN_DISTANCE_IN_CELLS)
      for (let nearRow = Math.max(0, row - JOIN_DISTANCE_IN_CELLS); nearRow <= lastRow; nearRow++)
        for (let nearColumn = Math.max(0, column - JOIN_DISTANCE_IN_CELLS); nearColumn <= lastColumn; nearColumn++) {
          const neighbor = nearRow * columns + nearColumn
          if (!cells[neighbor] || seen[neighbor]) continue
          seen[neighbor] = 1
          pending.push(neighbor)
        }
    }
    if (pixels >= MIN_REGION_PIXELS)
      found.push({ x: left, y: top, width: right - left + 1, height: bottom - top + 1, pixels })
  }

  const regions = found
    .toSorted((first, second) => second.pixels - first.pixels)
    .slice(0, MAX_REGIONS)
    .sort((first, second) => first.y - second.y || first.x - second.x)
    .map((region, index) => ({ id: index + 1, ...region }))
  return { regions, total: found.length }
}
