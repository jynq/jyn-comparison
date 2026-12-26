import type { CSSProperties, PointerEvent } from 'react'
import type { Region } from '../engine/compare'
import { useLanguage } from '../hooks/useLanguage'
import type { Result } from '../lib/comparer'
import type { Layout } from '../lib/layout'
import { Bitmap } from './Bitmap'
import styles from './Overlay.module.scss'
import type { View } from './Toolbar'

const FRAME_GAP = 5

const frame = (region: Region, { width, height }: Layout) =>
  ({
    '--left': (region.x - FRAME_GAP) / width,
    '--top': (region.y - FRAME_GAP) / height,
    '--width': (region.width + 2 * FRAME_GAP) / width,
    '--height': (region.height + 2 * FRAME_GAP) / height,
  }) as CSSProperties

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
  const { text } = useLanguage()
  const { result, view, split } = props
  const { width, height } = result.layout

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (view !== 'slider' || (event.target as Element).closest('button')) return
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
    } else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const box = event.currentTarget.getBoundingClientRect()
    props.onSplit(Math.max(0, Math.min(100, ((event.clientX - box.left) / box.width) * 100)))
  }

  return (
    <div
      className={styles.overlay}
      data-view={view}
      style={{ aspectRatio: `${width} / ${height}` }}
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
        result.regions.map((region) => (
          <button
            key={region.id}
            type="button"
            className={styles.mark}
            aria-label={text.difference(region.id)}
            aria-pressed={props.selected === region.id}
            style={frame(region, result.layout)}
            onClick={() => props.onSelect(region.id)}
          >
            <span>{region.id}</span>
          </button>
        ))}

      {view === 'slider' && (
        <div className={styles.split} style={{ left: `${split}%` }}>
          <input
            type="range"
            aria-label={text.split}
            value={Math.round(split)}
            onChange={(event) => props.onSplit(event.target.valueAsNumber)}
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
