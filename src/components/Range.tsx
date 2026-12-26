import { useId } from 'react'
import styles from './Range.module.scss'

export function Range(props: { label: string; ends: string[]; value: number; onChange: (value: number) => void }) {
  const id = useId()
  return (
    <div className={styles.range}>
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        type="range"
        value={props.value}
        onChange={(event) => props.onChange(event.target.valueAsNumber)}
      />
      <div className={styles.ends} aria-hidden>
        {props.ends.map((end) => (
          <span key={end}>{end}</span>
        ))}
      </div>
    </div>
  )
}
