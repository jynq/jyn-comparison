import pixelmatch from 'pixelmatch'

export type Rect = { x: number; y: number; w: number; h: number }
export type Region = Rect & { id: number; pixels: number }
export type Pixels = {
  a: Uint8ClampedArray
  b: Uint8ClampedArray
  w: number
  h: number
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
const FAINT = 0.15
const PATCH = 4
const CELL = 8
const REACH = 2
const MIN_PIXELS = 12

const toThreshold = (sensitivity: number) => 0.4 * Math.pow(0.02, sensitivity / 100)

export function compare({ a, b, w, h, overlap }: Pixels, sensitivity: number): Comparison {
  const ignoreMask = outside(overlap, w, h)
  const match = (threshold: number) => {
    const out = new Uint8ClampedArray(w * h * 4)
    pixelmatch(a, b, out, w, h, { threshold, diffMask: true, diffColor: MASK_COLOR, ignoreMask })
    return out
  }
  const threshold = toThreshold(sensitivity)
  const mask = match(threshold)
  addSolidPatches(mask, match(threshold * FAINT), w, h)

  let changed = 0
  for (const pixel of new Uint32Array(mask.buffer)) if (pixel) changed++
  const area = overlap.w * overlap.h
  return { mask, ...groupRegions(mask, w, h), score: area ? 1 - changed / area : 0 }
}

function outside(overlap: Rect, w: number, h: number) {
  if (overlap.w === w && overlap.h === h) return undefined
  const ignore = new Uint8Array(w * h).fill(1)
  for (let y = overlap.y; y < overlap.y + overlap.h; y++)
    ignore.fill(0, y * w + overlap.x, y * w + overlap.x + overlap.w)
  return ignore
}

// Font smoothing leaves thin traces, while a changed colour or shape leaves solid patches.
// Faint differences therefore count only where they fill a whole patch.
function addSolidPatches(mask: Uint8ClampedArray, faint: Uint8ClampedArray, w: number, h: number) {
  const out = new Uint32Array(mask.buffer)
  const weak = new Uint32Array(faint.buffer)
  const runs = new Uint8Array(w)
  for (let y = 0; y < h; y++) {
    let across = 0
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      runs[x] = weak[i] ? Math.min(PATCH, runs[x] + 1) : 0
      across = runs[x] === PATCH ? across + 1 : 0
      if (across < PATCH) continue
      for (let py = 0; py < PATCH; py++) out.fill(weak[i], i - py * w - PATCH + 1, i - py * w + 1)
    }
  }
}

export function groupRegions(mask: Uint8ClampedArray, w: number, h: number): { regions: Region[]; total: number } {
  const marked = new Uint32Array(mask.buffer, mask.byteOffset, w * h)
  const cols = Math.ceil(w / CELL)
  const rows = Math.ceil(h / CELL)
  const cells = new Uint32Array(cols * rows)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (marked[y * w + x]) cells[((y / CELL) | 0) * cols + ((x / CELL) | 0)]++

  const seen = new Uint8Array(cells.length)
  const found: Omit<Region, 'id'>[] = []
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start] || seen[start]) continue
    seen[start] = 1
    const queue = [start]
    let [left, top, right, bottom, pixels] = [w, h, 0, 0, 0]
    for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
      const cx = cell % cols
      const cy = (cell / cols) | 0
      pixels += cells[cell]
      for (let y = cy * CELL; y < Math.min(h, (cy + 1) * CELL); y++)
        for (let x = cx * CELL; x < Math.min(w, (cx + 1) * CELL); x++) {
          if (!marked[y * w + x]) continue
          left = Math.min(left, x)
          top = Math.min(top, y)
          right = Math.max(right, x)
          bottom = Math.max(bottom, y)
        }
      for (let ny = Math.max(0, cy - REACH); ny <= Math.min(rows - 1, cy + REACH); ny++)
        for (let nx = Math.max(0, cx - REACH); nx <= Math.min(cols - 1, cx + REACH); nx++) {
          const next = ny * cols + nx
          if (!cells[next] || seen[next]) continue
          seen[next] = 1
          queue.push(next)
        }
    }
    if (pixels >= MIN_PIXELS) found.push({ x: left, y: top, w: right - left + 1, h: bottom - top + 1, pixels })
  }

  const regions = found
    .toSorted((p, q) => q.pixels - p.pixels)
    .slice(0, MAX_REGIONS)
    .sort((p, q) => p.y - q.y || p.x - q.x)
    .map((region, i) => ({ id: i + 1, ...region }))
  return { regions, total: found.length }
}
