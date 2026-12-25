import type { PointerEvent } from 'react'
import type { Result } from '../lib/comparer'
import { text, type View } from '../lib/text'
import { Bitmap } from './Bitmap'
import styles from './Overlay.module.scss'

const GAP = 5

export function Overlay(props: {
  result: Result
  view: View
  opacity: number
  marks: boolean
  split: number
  onSplit: (percent: number) => void
  selected: number | null
  onSelect: (id: number) => void
}) {
  const { result, view, split } = props
  const { w, h } = result.layout

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (view !== 'slider' || (e.target as Element).closest('button')) return
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    props.onSplit(Math.max(0, Math.min(100, ((e.clientX - box.left) / box.width) * 100)))
  }

  return (
    <div
      className={styles.overlay}
      data-view={view}
      style={{ aspectRatio: `${w} / ${h}` }}
      onPointerDown={drag}
      onPointerMove={drag}
    >
      <Bitmap source={result.before} />
      <Bitmap
        source={result.after}
        className={view === 'map' ? styles.faded : undefined}
        style={
          view === 'slider'
            ? { clipPath: `inset(0 0 0 ${split}%)` }
            : view === 'overlay'
              ? { opacity: props.opacity / 100 }
              : undefined
        }
      />
      {view === 'map' && <Bitmap source={result.mask} />}

      {props.marks &&
        result.regions.map((r) => (
          <button
            key={r.id}
            type="button"
            className={styles.mark}
            aria-label={text.difference(r.id)}
            aria-pressed={props.selected === r.id}
            style={{
              left: `${((r.x - GAP) / w) * 100}%`,
              top: `${((r.y - GAP) / h) * 100}%`,
              width: `${((r.w + 2 * GAP) / w) * 100}%`,
              height: `${((r.h + 2 * GAP) / h) * 100}%`,
            }}
            onClick={() => props.onSelect(r.id)}
          >
            <span>{r.id}</span>
          </button>
        ))}

      {view === 'slider' && (
        <div className={styles.split} style={{ left: `${split}%` }}>
          <input
            type="range"
            aria-label={text.split}
            value={Math.round(split)}
            onChange={(e) => props.onSplit(e.target.valueAsNumber)}
          />
          <span className={styles.handle} aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      )}
    </div>
  )
}
