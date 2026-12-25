import { differences, percent, text } from '../lib/text'
import styles from './Summary.module.scss'

export function Summary(props: {
  score: number
  total: number
  working: boolean
  overlapping: boolean
  notes: string[]
}) {
  return (
    <section>
      <div className={styles.result} role="status" aria-busy={props.working}>
        <p className={styles.score}>
          {percent(props.score)} <small>{text.score}</small>
        </p>
        <p>{props.working ? text.working : differences(props.total)}</p>
      </div>
      <p className={styles.note}>{props.overlapping ? text.caveat : text.noOverlap}</p>
      {props.notes.map((note) => (
        <p key={note} className={styles.note}>
          {note}
        </p>
      ))}
    </section>
  )
}
