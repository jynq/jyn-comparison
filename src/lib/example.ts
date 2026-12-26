import type { Messages } from '../i18n'
import { getContext, makeCanvas, type Picture } from './pictures'

const WIDTH = 1200
const HEIGHT = 860
const FONT = '"Space Grotesk Variable", sans-serif'
const DARK_GREEN = '#143d2c'
const MUTED_GREEN = '#3d5a4c'
const LIGHT_GREEN = '#cfe3d6'

export function draw(content: Messages['example'], scale: number, built: boolean): HTMLCanvasElement {
  const canvas = makeCanvas(WIDTH * scale, HEIGHT * scale)
  const context = getContext(canvas)
  context.scale(scale, scale)
  const box = (x: number, y: number, width: number, height: number, radius: number, fill: string) => {
    context.fillStyle = fill
    context.beginPath()
    context.roundRect(x, y, width, height, radius)
    context.fill()
  }
  const write = (words: string, x: number, y: number, size: number, weight: number, fill: string) => {
    context.font = `${weight} ${size}px ${FONT}`
    context.fillStyle = fill
    context.fillText(words, x, y)
  }
  context.fillStyle = '#f3f7f4'
  context.fillRect(0, 0, WIDTH, HEIGHT)
  write(content.brand, 64, 58, 26, 700, DARK_GREEN)
  content.menu.forEach((item, index) => write(item, 720 + index * 112, 56, 16, 500, MUTED_GREEN))

  content.heading.forEach((line, index) => write(line, 64, 210 + index * 74, 68, 700, DARK_GREEN))
  write(content.lead, 64, 336, 20, 400, MUTED_GREEN)
  const buttonTop = built ? 388 : 372
  box(64, buttonTop, 178, 54, built ? 10 : 27, built ? '#14573a' : '#1f7a52')
  context.textAlign = 'center'
  write(content.button, 153, buttonTop + 34, 18, 600, '#ffffff')
  context.textAlign = 'start'

  box(700, 120, 436, 330, 28, LIGHT_GREEN)
  context.fillStyle = DARK_GREEN
  context.beginPath()
  context.ellipse(918, 285, 84, 118, 0.5, 0, Math.PI * 2)
  context.fill()
  context.strokeStyle = LIGHT_GREEN
  context.lineWidth = 9
  context.beginPath()
  context.moveTo(972, 186)
  context.bezierCurveTo(890, 240, 950, 320, 866, 386)
  context.stroke()

  const prices = [52, built ? 64 : 48, 39]
  const colors = ['#f2c879', '#e39b7b', built ? '#c9a3d4' : '#9cb7d9']
  content.coffees.forEach(({ name, taste }, index) => {
    const x = 64 + index * 365
    box(x, 520, 342, 270, 20, '#ffffff')
    box(x + 24, 544, 294, 120, 12, colors[index])
    write(name, x + 24, 706, 24, 700, DARK_GREEN)
    write(taste, x + 24, 734, 16, 400, MUTED_GREEN)
    write(content.price(prices[index]), x + 228, 716, 34, 700, DARK_GREEN)
  })
  return canvas
}

export async function loadExample(content: Messages['example']): Promise<{ before: Picture; after: Picture }> {
  await Promise.allSettled([400, 500, 600, 700].map((weight) => document.fonts.load(`${weight} 20px ${FONT}`, 'Każdy')))
  const picture = (name: string, source: HTMLCanvasElement): Picture => ({
    name,
    source,
    width: source.width,
    height: source.height,
    lossy: false,
    example: true,
  })
  return {
    before: picture(content.files.before, draw(content, 1, false)),
    after: picture(content.files.after, draw(content, 2, true)),
  }
}
