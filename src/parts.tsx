import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Region } from './diff'
import { download, type Picture, type Result } from './images'

export type View = 'slider' | 'overlay' | 'map'
export type Session = {
  before: Picture | null
  after: Picture | null
  result: Result | null
  error: string | null
  view: View
  setView: (v: View) => void
  marks: boolean
  setMarks: (v: boolean) => void
  opacity: number
  setOpacity: (v: number) => void
  sensitivity: number
  setSensitivity: (v: number) => void
  dx: number
  dy: number
  setShift: (dx: number, dy: number) => void
  selected: number | null
  select: (id: number | null) => void
  load: (slot: 'before' | 'after', file: File) => void
  loadExample: () => void
  reset: () => void
}

export const percent = (n: number) => {
  const shown = n < 1 ? Math.min(99.9, Math.floor(n * 1000) / 10) : 100
  return shown.toLocaleString('pl', { minimumFractionDigits: 1 }) + '%'
}
export const countLabel = (n: number) => {
  if (n === 1) return '1 różnica'
  const few = n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14)
  return `${n} ${few ? 'różnice' : 'różnic'}`
}
export const place = (r: Region) => `${r.x} px od lewej, ${r.y} px od góry`
export const size = (r: Region) => `${r.w} × ${r.h} px`

const VIEWS: [View, string][] = [
  ['slider', 'Suwak'],
  ['overlay', 'Nakładka'],
  ['map', 'Mapa różnic'],
]

export function Brand() {
  return (
    <a className="brand" href="https://jyn.com.pl" aria-label="JYN, strona główna">
      <span>&lt;</span>JYN<span>/&gt;</span>
    </a>
  )
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'Włącz ciemny motyw' : 'Włącz jasny motyw'
  return (
    <button
      type="button"
      className="icon"
      aria-label={label}
      title={label}
      onClick={() => {
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem('jyn-theme', next)
        } catch {}
        setTheme(next)
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        {theme === 'dark' ? (
          <>
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
        )}
      </svg>
    </button>
  )
}

export function ViewPicker({ s }: { s: Session }) {
  const name = useId()
  return (
    <fieldset className="segments">
      <legend className="sr">Widok</legend>
      {VIEWS.map(([key, label]) => (
        <label key={key}>
          <input type="radio" name={name} checked={s.view === key} onChange={() => s.setView(key)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Range(p: { label: string; value: number; onChange: (n: number) => void; low: string; high: string }) {
  const id = useId()
  return (
    <div className="range">
      <label htmlFor={id}>{p.label}</label>
      <input id={id} type="range" value={p.value} onChange={(e) => p.onChange(+e.target.value)} />
      <div className="ends" aria-hidden>
        <span>{p.low}</span>
        <span>{p.high}</span>
      </div>
    </div>
  )
}

export const Sensitivity = ({ s }: { s: Session }) => (
  <Range label="Czułość" value={s.sensitivity} onChange={s.setSensitivity} low="tylko wyraźne" high="każdy odcień" />
)
export const Opacity = ({ s }: { s: Session }) => (
  <Range label="Przezroczystość" value={s.opacity} onChange={s.setOpacity} low="projekt" high="strona" />
)

export function Marks({ s }: { s: Session }) {
  return (
    <label className="check">
      <input type="checkbox" checked={s.marks} onChange={(e) => s.setMarks(e.target.checked)} />
      Zaznacz różnice
    </label>
  )
}

export function Shift({ s }: { s: Session }) {
  return (
    <fieldset className="shift">
      <legend>Przesuń stronę (px)</legend>
      <label>
        w prawo
        <input type="number" value={s.dx} onChange={(e) => s.setShift(+e.target.value, s.dy)} />
      </label>
      <label>
        w dół
        <input type="number" value={s.dy} onChange={(e) => s.setShift(s.dx, +e.target.value)} />
      </label>
    </fieldset>
  )
}

export const Download = ({ result }: { result: Result }) => (
  <button type="button" className="btn primary" onClick={() => download(result)}>
    Pobierz obraz
  </button>
)

export const CAVEAT = 'To wskazówka, a nie ocena. Jeden dodatkowy odstęp u góry przesuwa resztę strony i zaniża wynik.'

export function Drop({ s, slot }: { s: Session; slot: 'before' | 'after' }) {
  const [over, setOver] = useState(false)
  const picture = s[slot]
  return (
    <label
      className="drop"
      data-over={over || undefined}
      data-filled={picture ? '' : undefined}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const files = [...e.dataTransfer.files]
        if (files.length > 1) {
          s.load('before', files[0])
          s.load('after', files[1])
        } else if (files[0]) s.load(slot, files[0])
      }}
    >
      <input
        className="sr"
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && s.load(slot, e.target.files[0])}
      />
      <strong>{slot === 'before' ? 'Projekt' : 'Strona'}</strong>
      <span>{picture ? picture.name : 'Upuść obraz, wklej go albo kliknij'}</span>
    </label>
  )
}

export function Bitmap({ source, region, className, style }: BitmapProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { x, y, w, h } = region ?? { x: 0, y: 0, w: source.width, h: source.height }
  useEffect(() => {
    const c = ref.current!
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, w, h)
  }, [source, x, y, w, h])
  return <canvas ref={ref} className={className} style={style} />
}
type Box = { x: number; y: number; w: number; h: number }
type BitmapProps = { source: HTMLCanvasElement; region?: Box; className?: string; style?: CSSProperties }

export function Compare(p: {
  s: Session
  result: Result
  region?: Box
  split: number
  onSplit: (n: number) => void
  marks?: boolean
}) {
  const { s, result, region, split } = p
  const area = region ?? { x: 0, y: 0, w: result.w, h: result.h }
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (s.view !== 'slider' || (e.type === 'pointermove' && !e.buttons)) return
    if ((e.target as Element).closest('button')) return
    if (e.type === 'pointerdown' && e.pointerType === 'mouse') e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    p.onSplit(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)))
  }
  return (
    <div
      className="compare"
      data-view={s.view}
      style={{ aspectRatio: `${area.w} / ${area.h}` }}
      onPointerDown={drag}
      onPointerMove={drag}
    >
      <Bitmap source={result.a} region={region} />
      {s.view === 'slider' && (
        <Bitmap source={result.b} region={region} style={{ clipPath: `inset(0 0 0 ${split}%)` }} />
      )}
      {s.view === 'overlay' && <Bitmap source={result.b} region={region} style={{ opacity: s.opacity / 100 }} />}
      {s.view === 'map' && (
        <>
          <Bitmap source={result.b} region={region} className="faded" />
          <Bitmap source={result.mask} region={region} />
        </>
      )}
      {p.marks &&
        result.regions.map((r) => (
          <button
            key={r.id}
            type="button"
            className="mark"
            aria-label={`Różnica ${r.id}`}
            aria-pressed={s.selected === r.id}
            style={{
              left: `${((r.x - 5) / result.w) * 100}%`,
              top: `${((r.y - 5) / result.h) * 100}%`,
              width: `${((r.w + 10) / result.w) * 100}%`,
              height: `${((r.h + 10) / result.h) * 100}%`,
            }}
            onClick={() => s.select(r.id)}
          >
            <b>{r.id}</b>
          </button>
        ))}
      {s.view === 'slider' && (
        <div className="split" style={{ left: `${split}%` }}>
          <input
            type="range"
            aria-label="Granica między projektem a stroną"
            value={Math.round(split)}
            onChange={(e) => p.onSplit(+e.target.value)}
          />
          <i aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </i>
        </div>
      )}
    </div>
  )
}

export const around = (r: Region, result: Result, pad: number): Box => {
  const x = Math.max(0, r.x - pad)
  const y = Math.max(0, r.y - pad)
  return { x, y, w: Math.min(result.w, r.x + r.w + pad) - x, h: Math.min(result.h, r.y + r.h + pad) - y }
}

export function Stage({ s, result }: { s: Session; result: Result }) {
  const box = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [split, setSplit] = useState(50)
  const region = result.regions.find((r) => r.id === s.selected)
  const key = region && `${region.id}:${region.x}:${region.y}`

  useEffect(() => {
    if (!region) return
    const el = box.current!
    const fit = el.clientWidth / result.w
    const z = Math.min(
      4 / fit,
      Math.max(1, Math.min(result.w / (region.w + 160), el.clientHeight / fit / (region.h + 160))),
    )
    setZoom(z)
    setSplit(((region.x + region.w / 2) / result.w) * 100)
    requestAnimationFrame(() =>
      el.scrollTo({
        left: (region.x + region.w / 2) * fit * z - el.clientWidth / 2,
        top: (region.y + region.h / 2) * fit * z - el.clientHeight / 2,
      }),
    )
  }, [key])

  const whole = () => {
    setZoom(1)
    setSplit(50)
    s.select(null)
  }
  return (
    <div className="stage">
      <div className="scroller" ref={box} tabIndex={0} role="region" aria-label="Porównanie obrazów">
        <div style={{ width: `${zoom * 100}%` }}>
          <Compare s={s} result={result} split={split} onSplit={setSplit} marks={s.marks} />
        </div>
      </div>
      <div className="zoom">
        <button type="button" aria-label="Oddal" onClick={() => setZoom((z) => Math.max(1, z / 1.5))}>
          −
        </button>
        <button type="button" onClick={whole}>
          Całość
        </button>
        <button type="button" aria-label="Przybliż" onClick={() => setZoom((z) => Math.min(8, z * 1.5))}>
          +
        </button>
      </div>
    </div>
  )
}
