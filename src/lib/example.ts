import { makeCanvas, type Picture } from './pictures'

const W = 1200
const H = 860
const FONT = '"Space Grotesk Variable", sans-serif'

export function draw(scale: number, built: boolean): HTMLCanvasElement {
  const canvas = makeCanvas(W * scale, H * scale)
  const c = canvas.getContext('2d')!
  c.scale(scale, scale)
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  const text = (s: string, x: number, y: number, size: number, weight: number, fill: string) => {
    c.font = `${weight} ${size}px ${FONT}`
    c.fillStyle = fill
    c.fillText(s, x, y)
  }
  c.fillStyle = '#f3f7f4'
  c.fillRect(0, 0, W, H)
  text('Ziarno', 64, 58, 26, 700, '#143d2c')
  ;['Kawy', 'Subskrypcja', 'Palarnia', 'Kontakt'].forEach((s, i) => text(s, 720 + i * 112, 56, 16, 500, '#3d5a4c'))

  text('Kawa palona', 64, 210, 68, 700, '#143d2c')
  text('w tym tygodniu', 64, 284, 68, 700, '#143d2c')
  text('Trzy ziarna, jedna paczka, dostawa we wtorek.', 64, 336, 20, 400, '#3d5a4c')
  const by = built ? 388 : 372
  box(64, by, 178, 54, built ? 10 : 27, built ? '#14573a' : '#1f7a52')
  text('Kup teraz', 113, by + 34, 18, 600, '#ffffff')

  box(700, 120, 436, 330, 28, '#cfe3d6')
  c.fillStyle = '#143d2c'
  c.beginPath()
  c.ellipse(918, 285, 84, 118, 0.5, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#cfe3d6'
  c.lineWidth = 9
  c.beginPath()
  c.moveTo(972, 186)
  c.bezierCurveTo(890, 240, 950, 320, 866, 386)
  c.stroke()

  const cards = [
    ['Etiopia', 'jaśmin, brzoskwinia', '52 zł', '#f2c879'],
    ['Kolumbia', 'karmel, jabłko', built ? '64 zł' : '48 zł', '#e39b7b'],
    ['Brazylia', 'orzech, kakao', '39 zł', built ? '#c9a3d4' : '#9cb7d9'],
  ]
  cards.forEach(([name, notes, price, color], i) => {
    const x = 64 + i * 365
    box(x, 520, 342, 270, 20, '#ffffff')
    box(x + 24, 544, 294, 120, 12, color)
    text(name, x + 24, 706, 24, 700, '#143d2c')
    text(notes, x + 24, 734, 16, 400, '#3d5a4c')
    text(price, x + 228, 716, 34, 700, '#143d2c')
  })
  return canvas
}

export async function loadExample(): Promise<[Picture, Picture]> {
  await Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 20px ${FONT}`, 'Każdy')))
  const picture = (name: string, source: HTMLCanvasElement): Picture => ({
    name,
    source,
    width: source.width,
    height: source.height,
    lossy: false,
    example: true,
  })
  return [picture('Projekt.png', draw(1, false)), picture('Strona.png', draw(2, true))]
}
