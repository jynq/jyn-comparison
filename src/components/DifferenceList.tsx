import { useEffect, useRef } from 'react'
import type { Rect, Region } from '../engine/compare'
import type { Result } from '../lib/comparer'
import { position, size, text } from '../lib/text'
import { Bitmap } from './Bitmap'
import styles from './DifferenceList.module.scss'

const MARGIN = 16

function thumbnail(region: Region, w: number, h: number): Rect {
  const x = Math.max(0, region.x - MARGIN)
  const y = Math.max(0, region.y - MARGIN)
  return {
    x,
    y,
    w: Math.min(w, region.x + region.w + MARGIN) - x,
    h: Math.min(h, region.y + region.h + MARGIN) - y,
  }
}

export function DifferenceList(props: {
  result: Pick<Result, 'after' | 'regions' | 'total'>
  selected: number | null
  onSelect: (id: number) => void
}) {
  const { regions, total, after } = props.result
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const box = list.current
    const item = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!box || !item) return
    const outer = box.getBoundingClientRect()
    const inner = item.getBoundingClientRect()
    if (inner.top < outer.top) box.scrollTop -= outer.top - inner.top
    else if (inner.bottom > outer.bottom) box.scrollTop += inner.bottom - outer.bottom
  }, [props.selected])

  if (!regions.length) return <p className={styles.none}>{text.noDifferences}</p>
  return (
    <ol ref={list} className={styles.list}>
      {regions.map((region) => (
        <li key={region.id}>
          <button
            type="button"
            className={styles.item}
            aria-pressed={props.selected === region.id}
            onClick={() => props.onSelect(region.id)}
          >
            <Bitmap source={after} area={thumbnail(region, after.width, after.height)} />
            <span className={styles.number}>{region.id}</span>
            <span className={styles.data}>
              {size(region)}
              <small>{position(region)}</small>
            </span>
          </button>
        </li>
      ))}
      {total > regions.length && <li className={styles.more}>{text.more(total - regions.length)}</li>}
    </ol>
  )
}
