import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Region } from '../engine/compare'
import type { Result } from '../lib/comparer'
import { text, type View } from '../lib/text'
import { Overlay } from './Overlay'
import styles from './Stage.module.scss'

export type Focus = { region: Region }
type Camera = { zoom: number; x: number; y: number }

const FIT: Camera = { zoom: 1, x: 0.5, y: 0 }
const STEP = 1.5
const MAX_ZOOM = 12
const MAX_PIXEL_SIZE = 4
const MARGIN = 80

export function Stage(props: {
  result: Result
  view: View
  opacity: number
  marks: boolean
  focus: Focus | null
  onSelect: (id: number) => void
}) {
  const { result, focus } = props
  const { w, h } = result.layout
  const box = useRef<HTMLDivElement>(null)
  const [camera, setCamera] = useState(FIT)
  const [split, setSplit] = useState(50)

  useLayoutEffect(() => {
    const el = box.current!
    el.scrollTo({
      left: camera.x * el.scrollWidth - el.clientWidth / 2,
      top: camera.y * el.scrollHeight - el.clientHeight / 2,
    })
  }, [camera])

  useEffect(() => {
    if (!focus) return
    const el = box.current!
    const { region } = focus
    const fit = el.clientWidth / w
    const zoom = Math.min(
      w / (region.w + 2 * MARGIN),
      el.clientHeight / fit / (region.h + 2 * MARGIN),
      MAX_PIXEL_SIZE / fit,
    )
    const x = (region.x + region.w / 2) / w
    setCamera({ zoom: Math.max(1, Math.min(MAX_ZOOM, zoom)), x, y: (region.y + region.h / 2) / h })
    setSplit(x * 100)
    el.scrollIntoView({ block: 'nearest' })
  }, [focus, w, h])

  const zoomBy = (factor: number) => {
    const el = box.current!
    setCamera(({ zoom }) => ({
      zoom: Math.max(1, Math.min(MAX_ZOOM, zoom * factor)),
      x: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      y: (el.scrollTop + el.clientHeight / 2) / el.scrollHeight,
    }))
  }

  return (
    <div className={styles.stage} style={{ '--ratio': w / h } as CSSProperties}>
      {props.view === 'slider' && (
        <div className={styles.sides} aria-hidden>
          <span>{text.slots.before}</span>
          <span>{text.slots.after}</span>
        </div>
      )}
      <div className={styles.scroller} ref={box} tabIndex={0} role="region" aria-label={text.stage}>
        <div style={{ width: `${camera.zoom * 100}%` }}>
          <Overlay
            result={result}
            view={props.view}
            opacity={props.opacity}
            marks={props.marks}
            split={split}
            onSplit={setSplit}
            selected={focus?.region.id ?? null}
            onSelect={props.onSelect}
          />
        </div>
      </div>
      <div className={styles.zoom}>
        <button type="button" aria-label={text.zoomOut} onClick={() => zoomBy(1 / STEP)}>
          −
        </button>
        <button
          type="button"
          onClick={() => {
            setCamera({ ...FIT })
            setSplit(50)
          }}
        >
          {text.fit}
        </button>
        <button type="button" aria-label={text.zoomIn} onClick={() => zoomBy(STEP)}>
          +
        </button>
      </div>
    </div>
  )
}
