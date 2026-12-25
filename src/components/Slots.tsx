import type { Picture } from '../lib/pictures'
import { text, type Slot } from '../lib/text'
import styles from './Slots.module.scss'

const SLOTS: Slot[] = ['before', 'after']

export function Slots(props: {
  pictures: Record<Slot, Picture | null>
  dragging: boolean
  onFiles: (files: File[], target: Slot) => void
  onClear: () => void
}) {
  const { pictures, dragging } = props
  return (
    <>
      <div className={styles.pair} data-dragging={dragging || undefined}>
        {SLOTS.map((slot) => (
          <label key={slot} className={styles.slot} data-slot={slot} data-filled={pictures[slot] ? '' : undefined}>
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              onChange={(e) => {
                props.onFiles([...(e.target.files ?? [])], slot)
                e.target.value = ''
              }}
            />
            <strong>{text.slots[slot]}</strong>
            <span>{pictures[slot]?.name ?? text.emptySlot}</span>
          </label>
        ))}
      </div>
      {(pictures.before || pictures.after) && (
        <button type="button" className={styles.clear} onClick={props.onClear}>
          {text.clear}
        </button>
      )}
    </>
  )
}
