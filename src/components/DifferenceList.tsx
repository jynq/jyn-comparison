import { useEffect, useRef } from 'react'
import { MAX_REGIONS, type Rect, type Region, type Size } from '../engine/compare'
import { useLanguage } from '../hooks/useLanguage'
import { position, size } from '../i18n/format'
import type { Result } from '../lib/comparer'
import { Bitmap } from './Bitmap'
import styles from './DifferenceList.module.scss'

const MARGIN = 16
const THUMBNAIL_SIZE: Size = { width: 264, height: 168 }

function thumbnail(region: Region, image: Size): Rect {
  const x = Math.max(0, region.x - MARGIN)
  const y = Math.max(0, region.y - MARGIN)
  return {
    x,
    y,
    width: Math.min(image.width, region.x + region.width + MARGIN) - x,
    height: Math.min(image.height, region.y + region.height + MARGIN) - y,
  }
}

export function DifferenceList(props: {
  result: Pick<Result, 'after' | 'regions' | 'total'>
  emptyText: string
  selected: number | null
  onSelect: (id: number) => void
}) {
  const { text } = useLanguage()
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

  if (!regions.length) return <p className={styles.none}>{props.emptyText}</p>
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
            <Bitmap source={after} area={thumbnail(region, after)} maxSize={THUMBNAIL_SIZE} />
            <span className={styles.number}>{region.id}</span>
            <span className={styles.data}>
              {size(region)}
              <small>{position(region)}</small>
            </span>
          </button>
        </li>
      ))}
      {total > regions.length && <li className={styles.more}>{text.more(MAX_REGIONS, total - regions.length)}</li>}
    </ol>
  )
}
