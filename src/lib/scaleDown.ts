import type { Size } from '../engine/compare'

type Rows = { top: number; height: number }
type ReadRows = (rows: Rows) => Uint8ClampedArray

const STRIP_HEIGHT = 512

export function scaleDown(source: Size, width: number, visible: Rows, readRows: ReadRows) {
  const scale = source.width / width
  const output = new Uint8ClampedArray(width * visible.height * 4)
  const rowsPerStrip = Math.max(1, Math.floor(STRIP_HEIGHT / scale))

  for (let first = 0; first < visible.height; first += rowsPerStrip) {
    const last = Math.min(visible.height, first + rowsPerStrip)
    const stripTop = Math.floor((visible.top + first) * scale)
    const stripBottom = Math.min(source.height, Math.ceil((visible.top + last) * scale))
    const strip = readRows({ top: stripTop, height: stripBottom - stripTop })
    for (let row = first; row < last; row++) {
      const top = (visible.top + row) * scale - stripTop
      const bottom = Math.min(stripBottom, (visible.top + row + 1) * scale) - stripTop
      averageRow(strip, source.width, top, bottom, output, row * width, width, scale)
    }
  }
  return output
}

function averageRow(
  strip: Uint8ClampedArray,
  stripWidth: number,
  top: number,
  bottom: number,
  output: Uint8ClampedArray,
  outputStart: number,
  width: number,
  scale: number,
) {
  for (let column = 0; column < width; column++) {
    const left = column * scale
    const right = Math.min(stripWidth, (column + 1) * scale)
    let [red, green, blue, total] = [0, 0, 0, 0]
    for (let y = Math.floor(top); y < bottom; y++) {
      const rowWeight = Math.min(bottom, y + 1) - Math.max(top, y)
      for (let x = Math.floor(left); x < right; x++) {
        const weight = rowWeight * (Math.min(right, x + 1) - Math.max(left, x))
        const position = (y * stripWidth + x) * 4
        red += strip[position] * weight
        green += strip[position + 1] * weight
        blue += strip[position + 2] * weight
        total += weight
      }
    }
    const target = (outputStart + column) * 4
    output[target] = red / total
    output[target + 1] = green / total
    output[target + 2] = blue / total
    output[target + 3] = 255
  }
}
