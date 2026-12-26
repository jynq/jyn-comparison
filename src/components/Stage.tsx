import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Region } from '../engine/compare'
import { useLanguage } from '../hooks/useLanguage'
import type { Result } from '../lib/comparer'
import { Overlay } from './Overlay'
import styles from './Stage.module.scss'
import type { View } from './Toolbar'

export type Focus = { region: Region }
type Camera = { zoom: number; x: number; y: number }

const WHOLE_IMAGE: Camera = { zoom: 1, x: 0.5, y: 0 }
const ZOOM_STEP = 1.5
const MAX_ZOOM = 12
const MAX_PIXEL_SIZE = 4
const FOCUS_MARGIN = 80

export function Stage(props: {
  result: Result
  view: View
  opacity: number
  marks: boolean
  focus: Focus | null
  onSelect: (id: number) => void
}) {
  const { text } = useLanguage()
  const { result, focus } = props
  const { width, height } = result.layout
  const scroller = useRef<HTMLDivElement>(null)
  const [camera, setCamera] = useState(WHOLE_IMAGE)
  const [split, setSplit] = useState(50)

  useLayoutEffect(() => {
    const element = scroller.current!
    element.scrollTo({
      left: camera.x * element.scrollWidth - element.clientWidth / 2,
      top: camera.y * element.scrollHeight - element.clientHeight / 2,
    })
  }, [camera])

  useEffect(() => {
    if (!focus) return
    const element = scroller.current!
    const { region } = focus
    const fit = element.clientWidth / width
    const zoom = Math.min(
      width / (region.width + 2 * FOCUS_MARGIN),
      element.clientHeight / fit / (region.height + 2 * FOCUS_MARGIN),
      MAX_PIXEL_SIZE / fit,
    )
    const x = (region.x + region.width / 2) / width
    setCamera({ zoom: Math.max(1, Math.min(MAX_ZOOM, zoom)), x, y: (region.y + region.height / 2) / height })
    setSplit(x * 100)
    element.scrollIntoView({ block: 'nearest' })
  }, [focus, width, height])

  const zoomBy = (factor: number) => {
    const element = scroller.current!
    setCamera(({ zoom }) => ({
      zoom: Math.max(1, Math.min(MAX_ZOOM, zoom * factor)),
      x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
      y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
    }))
  }

  return (
    <div className={styles.stage} style={{ '--ratio': width / height } as CSSProperties}>
      {props.view === 'slider' && (
        <div className={styles.sides} aria-hidden>
          <span>{text.slots.before}</span>
          <span>{text.slots.after}</span>
        </div>
      )}
      <div className={styles.scroller} ref={scroller} tabIndex={0} role="region" aria-label={text.stage}>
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
        <button type="button" aria-label={text.zoomOut} onClick={() => zoomBy(1 / ZOOM_STEP)}>
          −
        </button>
        <button
          type="button"
          onClick={() => {
            setCamera({ ...WHOLE_IMAGE })
            setSplit(50)
          }}
        >
          {text.fit}
        </button>
        <button type="button" aria-label={text.zoomIn} onClick={() => zoomBy(ZOOM_STEP)}>
          +
        </button>
      </div>
    </div>
  )
}
