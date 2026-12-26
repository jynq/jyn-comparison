import { useLanguage } from '../hooks/useLanguage'
import type { Pictures, Slot } from '../lib/pictures'
import styles from './Slots.module.scss'

const SLOTS: Slot[] = ['before', 'after']

export function Slots(props: {
  pictures: Pictures
  dragging: boolean
  onFiles: (files: File[], target: Slot) => void
  onClear: () => void
}) {
  const { text } = useLanguage()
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
              onChange={(event) => {
                props.onFiles([...(event.target.files ?? [])], slot)
                event.target.value = ''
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
