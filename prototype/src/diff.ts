import pixelmatch from 'pixelmatch'

export type Region = { id: number; x: number; y: number; w: number; h: number; pixels: number }

const CELL = 8
const REACH = 2
const MIN_PIXELS = 12

const FAINT = 0.15
const PATCH = 4

// Font smoothing leaves thin traces, a changed colour or shape leaves solid patches,
// so faint differences count only where they fill a whole patch.
export function diffPixels(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  mask: Uint8ClampedArray,
  w: number,
  h: number,
  threshold: number,
) {
  const color = { diffMask: true, diffColor: [214, 24, 95] as [number, number, number] }
  pixelmatch(a, b, mask, w, h, { ...color, threshold })
  const faint = new Uint8ClampedArray(mask.length)
  pixelmatch(a, b, faint, w, h, { ...color, threshold: threshold * FAINT })

  const out = new Uint32Array(mask.buffer)
  const weak = new Uint32Array(faint.buffer)
  const run = new Uint16Array(w)
  for (let y = 0; y < h; y++) {
    let across = 0
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      run[x] = weak[i] ? run[x] + 1 : 0
      across = run[x] >= PATCH ? across + 1 : 0
      if (across >= PATCH)
        for (let py = 0; py < PATCH; py++) for (let px = 0; px < PATCH; px++) out[i - py * w - px] = weak[i]
    }
  }
  let count = 0
  for (const v of out) if (v) count++
  return { count, regions: groupRegions(mask, w, h) }
}

export function groupRegions(mask: Uint8ClampedArray, w: number, h: number): Region[] {
  const cols = Math.ceil(w / CELL)
  const rows = Math.ceil(h / CELL)
  const cells = new Uint32Array(cols * rows)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (mask[(y * w + x) * 4 + 3]) cells[((y / CELL) | 0) * cols + ((x / CELL) | 0)]++

  const seen = new Uint8Array(cells.length)
  const out: Region[] = []
  for (let start = 0; start < cells.length; start++) {
    if (!cells[start] || seen[start]) continue
    seen[start] = 1
    const stack = [start]
    let x0 = w
    let y0 = h
    let x1 = 0
    let y1 = 0
    let pixels = 0
    while (stack.length) {
      const c = stack.pop()!
      const cx = c % cols
      const cy = (c / cols) | 0
      pixels += cells[c]
      for (let y = cy * CELL; y < Math.min(h, (cy + 1) * CELL); y++)
        for (let x = cx * CELL; x < Math.min(w, (cx + 1) * CELL); x++)
          if (mask[(y * w + x) * 4 + 3]) {
            x0 = Math.min(x0, x)
            y0 = Math.min(y0, y)
            x1 = Math.max(x1, x)
            y1 = Math.max(y1, y)
          }
      for (let ny = Math.max(0, cy - REACH); ny <= Math.min(rows - 1, cy + REACH); ny++)
        for (let nx = Math.max(0, cx - REACH); nx <= Math.min(cols - 1, cx + REACH); nx++) {
          const n = ny * cols + nx
          if (cells[n] && !seen[n]) {
            seen[n] = 1
            stack.push(n)
          }
        }
    }
    if (pixels >= MIN_PIXELS) out.push({ id: 0, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, pixels })
  }
  return out.sort((p, q) => p.y - q.y || p.x - q.x).map((r, i) => ({ ...r, id: i + 1 }))
}
